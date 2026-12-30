/* Made-up products in Square's format, one per state. `npm run dev` uses them when
   there are no Square keys; production builds never include them. */
import type { SquareCatalog, SquareObject, SquareVariation } from './square';

const usd = (dollars: number) => ({ amount: dollars * 100, currency: 'USD' });

/* These have stock tracking on. Anything else is made to order, if its item can be. */
const counts = new Map([
  ['EARRINGS-V', 1],
  ['DRAGON-SMALL', 4],
  ['DRAGON-LARGE', 0],
  ['TRAY-V', 3],
  ['TRAY-OLD', 0],
  ['NECKLACE-V', 0],
]);

const variation = (id: string, name: string, dollars: number, image_ids?: string[]): SquareVariation => ({
  id,
  item_variation_data: { name, price_money: usd(dollars), image_ids, track_inventory: counts.has(id) },
});

/* A labeled gradient, so nobody mistakes it for a real product */
const image = (id: string, label: string, from: string, to: string): SquareObject => ({
  type: 'IMAGE',
  id,
  image_data: {
    url:
      'data:image/svg+xml,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900"><linearGradient id="g" x2="1" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient><rect width="1200" height="900" fill="url(#g)"/><text x="600" y="475" font-family="sans-serif" font-size="80" fill="#fff" text-anchor="middle">${label}</text></svg>`,
      ),
    caption: `Placeholder: ${label}`,
  },
});

const item = (
  id: string,
  fields: { mode?: string; slug?: string; leadTime?: string; credit?: string },
  data: NonNullable<SquareObject['item_data']>,
): SquareObject => ({
  type: 'ITEM',
  id,
  custom_attribute_values: {
    ...(fields.mode ? { website_mode: { selection_uid_values: [fields.mode] } } : {}),
    ...(fields.slug ? { website_slug: { string_value: fields.slug } } : {}),
    ...(fields.leadTime ? { lead_time: { string_value: fields.leadTime } } : {}),
    ...(fields.credit ? { design_credit: { string_value: fields.credit } } : {}),
  },
  item_data: data,
});

const text = (plain: string) => ({
  description_html: `<p>${plain}</p>`,
  description_plaintext: plain,
});

export const sampleCatalog: SquareCatalog = {
  locationId: 'SAMPLE',
  counts,
  objects: [
    {
      type: 'CUSTOM_ATTRIBUTE_DEFINITION',
      id: 'MODE',
      custom_attribute_definition_data: {
        selection_config: {
          allowed_selections: [
            { uid: 'stocked', name: 'Stocked' },
            { uid: 'mto', name: 'Made to order' },
            { uid: 'quote', name: 'Quote' },
          ],
        },
      },
    },
    { type: 'CATEGORY', id: 'JEWELRY', category_data: { name: 'Jewelry' } },
    { type: 'CATEGORY', id: 'PRINTS', category_data: { name: '3D Prints' } },
    {
      type: 'MODIFIER_LIST',
      id: 'COLOR',
      modifier_list_data: {
        name: 'Color',
        modifiers: [
          { modifier_data: { name: 'Teal' } },
          { modifier_data: { name: 'Black' } },
          { modifier_data: { name: 'Color-shift', price_money: usd(3) } },
        ],
      },
    },
    image('IMG-EARRINGS', 'Earrings', '#5b2a86', '#c86b98'),
    image('IMG-SCARAB', 'Necklace', '#7a4b00', '#c79a3b'),
    image('IMG-WORKSPACE', 'Dragon', '#17324d', '#3e8e9e'),
    image('IMG-SMALL', 'Small', '#0f5c4a', '#3f9e6d'),
    image('IMG-LARGE', 'Large', '#7a1f3d', '#c4574e'),
    image('IMG-COIN', 'Coin front', '#26408b', '#5c7fd6'),
    image('IMG-COIN-HAND', 'Coin back', '#4a4e69', '#8a8fa8'),
    image('IMG-LOGO', 'Logo', '#2f3e46', '#6d866c'),
    item('EARRINGS', { mode: 'stocked' }, {
      name: 'Sample Scarab Earrings',
      ...text('In stock, one version, never made to order.'),
      image_ids: ['IMG-EARRINGS'],
      categories: [{ id: 'JEWELRY' }],
      variations: [variation('EARRINGS-V', 'Regular', 28)],
    }),
    item('DRAGON', {
      mode: 'stocked',
      leadTime: '1 to 2 weeks',
      credit:
        'Based on [Sample Dragon](https://example.com/dragon) by Sample Designer, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Resized.',
    }, {
      name: 'Sample Articulated Dragon',
      ...text('Two sizes with their own photos. The small one is in stock, the large one sold out, and either can be made to order.'),
      image_ids: ['IMG-WORKSPACE'],
      categories: [{ id: 'PRINTS' }],
      modifier_list_info: [{ modifier_list_id: 'COLOR' }],
      variations: [
        variation('DRAGON-SMALL', 'Small', 15, ['IMG-SMALL']),
        variation('DRAGON-LARGE', 'Large', 30, ['IMG-LARGE']),
        variation('DRAGON-MTO', 'Made to order', 35),
      ],
    }),
    item('COIN', { mode: 'mto', slug: 'sample-coin', leadTime: 'About 1 week' }, {
      name: 'Sample Coin With a Rather Long Product Name',
      ...text('Always made to order.'),
      image_ids: ['IMG-COIN', 'IMG-COIN-HAND'],
      categories: [{ id: 'PRINTS' }],
      modifier_list_info: [{ modifier_list_id: 'COLOR' }],
      variations: [variation('COIN-V', 'Regular', 5)],
    }),
    item('TRAY', { mode: 'mto', leadTime: 'About 1 week' }, {
      name: 'Sample Dice Tray',
      ...text('Three in stock, one style sold out, and more can be made to order.'),
      categories: [{ id: 'PRINTS' }],
      modifier_list_info: [{ modifier_list_id: 'COLOR' }],
      variations: [
        variation('TRAY-V', 'Teal', 20),
        variation('TRAY-OLD', 'Black', 20),
        variation('TRAY-MTO', 'Any color', 25),
      ],
    }),
    item('NECKLACE', { mode: 'stocked' }, {
      name: 'Sample Scarab Necklace',
      ...text('One of a kind and already sold.'),
      image_ids: ['IMG-SCARAB'],
      categories: [{ id: 'JEWELRY' }],
      variations: [variation('NECKLACE-V', 'Regular', 65)],
    }),
    item('LOGO', { mode: 'quote' }, {
      name: 'Sample Custom Logo Print',
      ...text('Needs a quote, so there is no price.'),
      image_ids: ['IMG-LOGO'],
      variations: [variation('LOGO-V', 'Regular', 0)],
    }),
    item('HIDDEN', {}, {
      name: 'Hidden Sample',
      ...text('Website mode is blank, so this should never show.'),
      variations: [variation('HIDDEN-V', 'Regular', 1)],
    }),
  ],
};
