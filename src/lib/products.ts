import { loadSavedProducts, saveProducts } from './savedProducts';
import {
  getSquareCatalog,
  type SquareCatalog,
  type SquareMoney,
  type SquareObject,
  type SquareVariation,
} from './square';

export type Availability = 'in-stock' | 'made-to-order' | 'sold-out' | 'quote';

const availabilityLabel: Record<Availability, string> = {
  'in-stock': 'In stock',
  'made-to-order': 'Made to order',
  'sold-out': 'Sold out',
  quote: 'Custom quote',
};

/** What visitors read, e.g. "In stock, 3 left", or "3 left in total" for a product with versions. */
export function describeAvailability({
  availability,
  left,
  versions = [],
}: Pick<Product, 'availability' | 'left'> & Partial<Pick<Product, 'versions'>>): string {
  const total = versions.length > 0 ? ' in total' : '';
  return availabilityLabel[availability] + (left ? `, ${left} left${total}` : '');
}

export interface ProductPhoto {
  url: string;
  alt: string;
}

/* A piece of a credit line. Parts with a url are links. */
export interface CreditPart {
  text: string;
  url?: string;
}

/* A size, color, style and so on */
export interface ProductVersion {
  id: string;
  name: string;
  price: string;
  availability: Availability;
  left?: number;
  /* Set when it's in stock but can be made too */
  priceToMake?: string;
  /* Positions of its photos in the product's list */
  photos: number[];
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  descriptionHtml: string;
  descriptionText: string;
  /* The product's own photos first, then any that belong to a version */
  photos: ProductPhoto[];
  /* The item's first Square category. Not shown yet; here for grouping or filtering later. */
  category?: string;
  availability: Availability;
  /* How many are in stock, counting every version */
  left?: number;
  price: string;
  /* Missing when it can't be made to order. Can be set while it's in stock too. */
  madeToOrder?: { price: string };
  leadTime?: string;
  /* Who designed it, and the license. Missing for original designs. */
  designCredit?: CreditPart[];
  /* Empty when there's only one version. */
  versions: ProductVersion[];
  /* Choices for made-to-order items, e.g. Color: Red, Blue */
  choices: { name: string; options: string[] }[];
}

/* Sent with every shop page. Netlify keeps it for a minute, then can serve it for
   one more while it fetches a fresh copy. */
export const SHOP_CACHE_HEADER = 'Netlify-CDN-Cache-Control';
export const SHOP_CACHE = 'public, durable, max-age=60, stale-while-revalidate=60';

const PRICE_ON_REQUEST = 'Price on request';

/** All products on the site: in stock first, then by name. Null when Square isn't set up.
    If Square is down, the last list that loaded. Throws if there isn't one. */
export async function getProducts(): Promise<Product[] | null> {
  try {
    const catalog = await getSquareCatalog();
    if (!catalog) return null;
    const products = toProducts(catalog);
    await saveProducts(products);
    return products;
  } catch (error) {
    const saved = await loadSavedProducts();
    if (!saved) throw error;
    console.error('Showing the saved product list, because:', error);
    return saved;
  }
}

/** A product photo, resized by Netlify to the given width. In `npm run dev`, the original. */
export function photoUrl(url: string, width: number): string {
  if (import.meta.env.DEV) return url;
  return `/.netlify/images?url=${encodeURIComponent(url)}&w=${width}`;
}

export function toProducts(catalog: SquareCatalog): Product[] {
  const byId = new Map(catalog.objects.map((object) => [object.id, object]));
  // Dropdown fields store an id for the choice, so look up what each one says
  const selections = new Map(
    catalog.objects
      .flatMap((o) => o.custom_attribute_definition_data?.selection_config?.allowed_selections ?? [])
      .map(({ uid, name }) => [uid, name]),
  );

  const slugs = new Set<string>();
  return [...byId.values()]
    .filter((object) => object.type === 'ITEM' && isForSaleHere(object, catalog.locationId))
    .sort((a, b) => a.id.localeCompare(b.id)) // so a shared slug always goes to the same item
    .flatMap((item) => {
      const product = toProduct(item, catalog, byId, selections);
      if (!product) return [];
      if (slugs.has(product.slug)) {
        product.slug += `-${item.id.slice(-6).toLowerCase()}`;
      }
      slugs.add(product.slug);
      return [product];
    })
    .sort(
      (a, b) =>
        Number(b.availability === 'in-stock') - Number(a.availability === 'in-stock') ||
        a.name.localeCompare(b.name),
    );
}

function toProduct(
  item: SquareObject,
  { locationId, counts }: SquareCatalog,
  byId: Map<string, SquareObject>,
  selections: Map<string, string>,
): Product | null {
  const data = item.item_data!;
  const mode = readField(item, 'website_mode', selections)?.toLowerCase();
  if (mode !== 'stocked' && mode !== 'made to order' && mode !== 'quote') return null;

  const name = data.name ?? 'Untitled';
  const variations = (data.variations ?? []).filter((v) => !v.is_deleted);
  // Optional: a variation named "Made to order" gives it a different price
  const madeToOrder = variations.find((v) => isMadeToOrder(v));
  const canBeMade = mode === 'made to order' || (mode === 'stocked' && madeToOrder !== undefined);
  const regular = variations.filter((v) => !isMadeToOrder(v));

  const override = (v: SquareVariation) =>
    v.item_variation_data.location_overrides?.find((o) => o.location_id === locationId);
  const priceOf = (v: SquareVariation) => override(v)?.price_money ?? v.item_variation_data.price_money;
  // No count means it was never stocked, so it isn't available
  const stockOf = (v: SquareVariation) =>
    override(v)?.sold_out ? 0 : Math.max(0, Math.floor(counts.get(v.id) ?? 0));
  const isInStock = (v: SquareVariation) => stockOf(v) > 0;
  const pricedToMake = madeToOrder ? [madeToOrder] : regular;

  let availability: Availability;
  let priced: SquareVariation[];
  if (mode === 'quote') {
    availability = 'quote';
    priced = [];
  } else if (regular.some(isInStock)) {
    availability = 'in-stock';
    priced = regular.filter(isInStock);
  } else if (canBeMade) {
    availability = 'made-to-order';
    priced = pricedToMake;
  } else {
    availability = 'sold-out';
    priced = regular;
  }

  const versionAvailability = (v: SquareVariation): Availability => {
    if (isInStock(v)) return 'in-stock';
    return canBeMade ? 'made-to-order' : 'sold-out';
  };

  const photos = new Map<string, ProductPhoto>();
  const addPhotos = (ids: string[] = [], description: string) => {
    for (const id of ids) {
      const image = byId.get(id)?.image_data;
      if (image?.url && !photos.has(id)) photos.set(id, { url: image.url, alt: image.caption || description });
    }
  };
  addPhotos(data.image_ids, name);
  for (const v of regular) {
    addPhotos(v.item_variation_data.image_ids, `${name}, ${v.item_variation_data.name}`);
  }
  const photoIds = [...photos.keys()];

  return {
    id: item.id,
    slug: slugify(readField(item, 'website_slug', selections) || name) || item.id.toLowerCase(),
    name,
    descriptionHtml: data.description_html ?? '',
    descriptionText: data.description_plaintext ?? '',
    photos: [...photos.values()],
    category: byId.get(data.categories?.[0]?.id ?? '')?.category_data?.name,
    availability,
    left: availability === 'in-stock' ? regular.reduce((sum, v) => sum + stockOf(v), 0) : undefined,
    price: priceRange(priced.map(priceOf)),
    madeToOrder: canBeMade ? { price: priceRange(pricedToMake.map(priceOf)) } : undefined,
    leadTime: readField(item, 'lead_time', selections),
    designCredit: parseCredit(readField(item, 'design_credit', selections)),
    versions:
      regular.length > 1 && mode !== 'quote'
        ? regular.map((v) => {
            const versionStatus = versionAvailability(v);
            // Out of stock, it costs the made-to-order price if there is one
            const pricedAs = versionStatus === 'made-to-order' ? (madeToOrder ?? v) : v;
            return {
              id: v.id,
              name: v.item_variation_data.name ?? '',
              price: priceRange([priceOf(pricedAs)]),
              availability: versionStatus,
              left: stockOf(v) || undefined,
              priceToMake:
                canBeMade && versionStatus === 'in-stock' ? priceRange([priceOf(madeToOrder ?? v)]) : undefined,
              photos: (v.item_variation_data.image_ids ?? [])
                .map((id) => photoIds.indexOf(id))
                .filter((index) => index >= 0),
            };
          })
        : [],
    choices: (data.modifier_list_info ?? [])
      .filter((info) => info.enabled !== false)
      .flatMap((info) => {
        const list = byId.get(info.modifier_list_id)?.modifier_list_data;
        const options = (list?.modifiers ?? []).flatMap(({ modifier_data: modifier }) => {
          if (!modifier?.name) return [];
          const extra = modifier.price_money?.amount ? ` (+${formatMoney(modifier.price_money)})` : '';
          return [modifier.name + extra];
        });
        return options.length > 0 ? [{ name: list?.name ?? 'Options', options }] : [];
      }),
  };
}

function isForSaleHere(item: SquareObject, locationId: string): boolean {
  if (item.is_deleted || item.item_data?.is_archived) return false;
  if (item.absent_at_location_ids?.includes(locationId)) return false;
  return item.present_at_all_locations !== false || !!item.present_at_location_ids?.includes(locationId);
}

function isMadeToOrder(variation: SquareVariation): boolean {
  return variation.item_variation_data.name?.trim().toLowerCase() === 'made to order';
}

/** One of our custom fields. Square may put an app id in front of the key. */
function readField(item: SquareObject, key: string, selections: Map<string, string>): string | undefined {
  const field = Object.entries(item.custom_attribute_values ?? {}).find(
    ([fieldKey]) => fieldKey.split(':').pop() === key,
  )?.[1];
  return field?.string_value?.trim() || selections.get(field?.selection_uid_values?.[0] ?? '');
}

/** Splits a credit line into plain text and links, which are written [text](https://...). */
function parseCredit(credit: string | undefined): CreditPart[] | undefined {
  // Splitting on two groups gives: text, link text, url, text, link text, url, text...
  const pieces = credit?.split(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/);
  return pieces?.flatMap((text, i) => {
    if (i % 3 === 2 || !text) return [];
    return [i % 3 === 1 ? { text, url: pieces[i + 1] } : { text }];
  });
}

function priceRange(prices: (SquareMoney | undefined)[]): string {
  const known = prices.filter((price) => price !== undefined);
  if (known.length === 0) return PRICE_ON_REQUEST;
  const lowest = known.reduce((a, b) => (b.amount < a.amount ? b : a));
  const prefix = known.some((price) => price.amount !== lowest.amount) ? 'From ' : '';
  return prefix + formatMoney(lowest);
}

function formatMoney({ amount, currency }: SquareMoney): string {
  return (amount / 100).toLocaleString('en-US', { style: 'currency', currency });
}

function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
