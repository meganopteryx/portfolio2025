/* Made-up products in Square's format, one per state. `npm run dev` uses them when
   there are no Square keys; production builds never include them. */
import type { SquareCatalog, SquareObject, SquareVariation } from './square';

const usd = (dollars: number) => ({ amount: dollars * 100, currency: 'USD' });

const variation = (id: string, name: string, dollars: number, image_ids?: string[]): SquareVariation => ({
  id,
  item_variation_data: { name, price_money: usd(dollars), image_ids },
});

const image = (id: string, url: string, caption?: string): SquareObject => ({
  type: 'IMAGE',
  id,
  image_data: { url, caption },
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
  counts: new Map([
    ['EARRINGS-V', 1],
    ['DRAGON-SMALL', 4],
    ['DRAGON-LARGE', 0],
    ['COIN-V', 0],
    ['TRAY-V', 3],
    ['NECKLACE-V', 0],
  ]),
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
    image('IMG-EARRINGS', '/portfolio/amethyst-scarab/earrings.webp', 'A pair of scarab earrings'),
    image('IMG-SCARAB', '/portfolio/amethyst-scarab/amethyst-scarab-final.webp', 'A finished scarab necklace'),
    image('IMG-WORKSPACE', '/portfolio/amethyst-scarab/workspace.webp', 'The necklace being assembled on a workbench'),
    image('IMG-SMALL', '/case-studies/business-coin/cover.webp', 'The small version'),
    image('IMG-LARGE', '/portfolio/amethyst-scarab/scarab-posed.webp'),
    image('IMG-COIN', '/case-studies/business-coin/cover.webp', 'Round printed coins in teal and coral'),
    image('IMG-COIN-HAND', '/case-studies/business-coin/PXL_20250910_190038694.webp'),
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
      ...text('Two sizes. The small one is in stock, and the large one is made to order. Each has its own photo.'),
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
      ...text('Out of stock, so it switched to made to order by itself.'),
      image_ids: ['IMG-COIN', 'IMG-COIN-HAND'],
      categories: [{ id: 'PRINTS' }],
      modifier_list_info: [{ modifier_list_id: 'COLOR' }],
      variations: [variation('COIN-V', 'Regular', 5)],
    }),
    item('TRAY', { mode: 'mto', leadTime: 'About 1 week' }, {
      name: 'Sample Dice Tray',
      ...text('Three in stock, and more can be made to order.'),
      categories: [{ id: 'PRINTS' }],
      modifier_list_info: [{ modifier_list_id: 'COLOR' }],
      variations: [variation('TRAY-V', 'Regular', 20)],
    }),
    item('NECKLACE', { mode: 'stocked' }, {
      name: 'Sample Scarab Necklace',
      ...text('One of a kind and already sold.'),
      image_ids: ['IMG-SCARAB', 'IMG-WORKSPACE'],
      categories: [{ id: 'JEWELRY' }],
      variations: [variation('NECKLACE-V', 'Regular', 65)],
    }),
    item('LOGO', { mode: 'quote' }, {
      name: 'Sample Custom Logo Print',
      ...text('Needs a quote, so there is no price.'),
      image_ids: ['IMG-COIN-HAND'],
      variations: [variation('LOGO-V', 'Regular', 0)],
    }),
    item('HIDDEN', {}, {
      name: 'Hidden Sample',
      ...text('Website mode is blank, so this should never show.'),
      variations: [variation('HIDDEN-V', 'Regular', 1)],
    }),
  ],
};
