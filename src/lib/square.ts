/* Talks to Square. Server only: this is the one file that uses the access token. */
import { SQUARE_ACCESS_TOKEN, SQUARE_ENVIRONMENT, SQUARE_LOCATION_ID } from 'astro:env/server';

/* Only the parts of Square's catalog objects this site reads.
   https://developer.squareup.com/reference/square/objects/CatalogObject */
export interface SquareMoney {
  amount: number; // in cents
  currency: string;
}

export interface SquareVariation {
  id: string;
  is_deleted?: boolean;
  item_variation_data: {
    name?: string;
    price_money?: SquareMoney;
    image_ids?: string[];
    track_inventory?: boolean;
    location_overrides?: {
      location_id: string;
      price_money?: SquareMoney;
      track_inventory?: boolean;
      sold_out?: boolean;
    }[];
  };
}

export interface SquareObject {
  type: string;
  id: string;
  is_deleted?: boolean;
  present_at_all_locations?: boolean;
  present_at_location_ids?: string[];
  absent_at_location_ids?: string[];
  custom_attribute_values?: Record<
    string,
    { key?: string; string_value?: string; selection_uid_values?: string[] }
  >;
  item_data?: {
    name?: string;
    description_html?: string;
    description_plaintext?: string;
    is_archived?: boolean;
    image_ids?: string[];
    categories?: { id: string }[];
    modifier_list_info?: { modifier_list_id: string; enabled?: boolean }[];
    variations?: SquareVariation[];
  };
  image_data?: { url?: string; caption?: string };
  category_data?: { name?: string };
  modifier_list_data?: {
    name?: string;
    modifiers?: { modifier_data?: { name?: string; price_money?: SquareMoney } }[];
  };
  custom_attribute_definition_data?: {
    selection_config?: { allowed_selections?: { uid: string; name: string }[] };
  };
}

export interface SquareCatalog {
  locationId: string;
  /* Items and custom field definitions, plus the photos, categories and option lists they use */
  objects: SquareObject[];
  /* Variation id → number in stock. Variations that were never counted are missing. */
  counts: Map<string, number>;
}

const HOST = {
  sandbox: 'https://connect.squareupsandbox.com',
  production: 'https://connect.squareup.com',
};

interface SquarePage {
  cursor?: string;
  objects?: SquareObject[];
  related_objects?: SquareObject[];
  counts?: { catalog_object_id: string; quantity: string }[];
}

/** GET from Square, or POST when there's a body. */
async function callSquare(path: string, body?: object): Promise<Response> {
  return fetch(HOST[SQUARE_ENVIRONMENT] + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${SQUARE_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
      'Square-Version': '2026-11-18',
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
}

/** POST to Square and follow the cursor until there are no more pages. */
async function fetchAllPages(path: string, body: object): Promise<SquarePage[]> {
  const pages: SquarePage[] = [];
  let cursor: string | undefined;
  do {
    const response = await callSquare(path, { ...body, cursor });
    if (!response.ok) {
      throw new Error(`Square ${path} answered ${response.status}: ${await response.text()}`);
    }
    const page: SquarePage = await response.json();
    pages.push(page);
    cursor = page.cursor;
  } while (cursor);
  return pages;
}

/** With another account's location, Square doesn't complain: it just says nothing is in stock. */
let locationChecked = false;
async function checkLocation() {
  if (locationChecked) return;
  const { status } = await callSquare(`/v2/locations/${SQUARE_LOCATION_ID}`);
  if (status === 403 || status === 404) {
    throw new Error(
      `SQUARE_LOCATION_ID (${SQUARE_LOCATION_ID}) isn't in the account SQUARE_ACCESS_TOKEN belongs to. ` +
        `Copy both from the same ${SQUARE_ENVIRONMENT} account.`,
    );
  }
  locationChecked = status === 200;
}

/** The whole catalog with stock counts, or null when this site has no Square keys. */
export async function getSquareCatalog(): Promise<SquareCatalog | null> {
  if (!SQUARE_ACCESS_TOKEN || !SQUARE_LOCATION_ID) {
    // Made-up products for `npm run dev`. Left out of production builds.
    if (import.meta.env.DEV) return (await import('./sampleCatalog')).sampleCatalog;
    return null;
  }

  const [catalogPages] = await Promise.all([
    fetchAllPages('/v2/catalog/search', {
      // Photos and option lists come along as related objects, but categories don't
      object_types: ['ITEM', 'CATEGORY', 'CUSTOM_ATTRIBUTE_DEFINITION'],
      include_related_objects: true,
    }),
    checkLocation(),
  ]);
  const objects = catalogPages.flatMap((page) => [...(page.objects ?? []), ...(page.related_objects ?? [])]);

  const variationIds = objects.flatMap((o) => o.item_data?.variations ?? []).map((v) => v.id);
  const counts = new Map<string, number>();
  // Square takes up to 1000 ids at a time
  for (let i = 0; i < variationIds.length; i += 1000) {
    const countPages = await fetchAllPages('/v2/inventory/counts/batch-retrieve', {
      catalog_object_ids: variationIds.slice(i, i + 1000),
      location_ids: [SQUARE_LOCATION_ID],
      states: ['IN_STOCK'],
    });
    for (const count of countPages.flatMap((page) => page.counts ?? [])) {
      counts.set(count.catalog_object_id, Number(count.quantity));
    }
  }

  return { locationId: SQUARE_LOCATION_ID, objects, counts };
}
