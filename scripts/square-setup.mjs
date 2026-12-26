/* Sets up a Square account for the shop. Safe to run again: it skips whatever is already there.

   node --env-file=.env scripts/square-setup.mjs            creates the custom fields
   node --env-file=.env scripts/square-setup.mjs --samples  also adds sample products (sandbox only)
*/
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';

const { SQUARE_ENVIRONMENT, SQUARE_ACCESS_TOKEN, SQUARE_LOCATION_ID } = process.env;
const isSandbox = SQUARE_ENVIRONMENT === 'sandbox';
const host = isSandbox ? 'https://connect.squareupsandbox.com' : 'https://connect.squareup.com';

if (!['sandbox', 'production'].includes(SQUARE_ENVIRONMENT) || !SQUARE_ACCESS_TOKEN || !SQUARE_LOCATION_ID) {
  fail('Fill in SQUARE_ENVIRONMENT, SQUARE_ACCESS_TOKEN and SQUARE_LOCATION_ID in .env first.');
}
const withSamples = process.argv.includes('--samples');
if (withSamples && !isSandbox) fail('Sample products can only be added to the sandbox.');

const { locations = [] } = await square('GET', '/v2/locations');
if (!locations.some(({ id }) => id === SQUARE_LOCATION_ID)) {
  const found = locations.map(({ id, name }) => `${id} (${name})`).join(', ');
  fail(`SQUARE_LOCATION_ID isn't a location in this account. It has: ${found}`);
}

const fields = await createFields();
if (withSamples) await createSamples(fields);

async function createFields() {
  const wanted = [
    {
      key: 'website_mode',
      name: 'Website mode',
      description: 'How meganopteryx.com sells this item. Blank keeps it off the site.',
      type: 'SELECTION',
      selection_config: {
        max_allowed_selections: 1,
        allowed_selections: ['Stocked', 'Made to order', 'Quote'].map((name) => ({ name })),
      },
    },
    {
      key: 'website_slug',
      name: 'Website slug',
      description: 'Optional. The end of the web address, such as amethyst-scarab.',
      type: 'STRING',
    },
    {
      key: 'lead_time',
      name: 'Lead time',
      description: 'For made-to-order items, such as 1 to 2 weeks.',
      type: 'STRING',
    },
    {
      key: 'design_credit',
      name: 'Design credit',
      description: 'For designs by other people. Links: Based on [Name](https://...) by Designer, [CC BY 4.0](https://...).',
      type: 'STRING',
    },
    // The site doesn't read these two yet; they're for the made-to-order popup
    {
      key: 'color_parts',
      name: 'Color parts',
      description: 'Parts that each get their own color, such as Body, Wings, Base. Blank means one color.',
      type: 'STRING',
    },
    {
      key: 'customization_fee',
      name: 'Customization fee',
      description: 'In dollars. Added to the estimate for custom work. Blank means no estimate is shown.',
      type: 'NUMBER',
      number_config: { precision: 2 },
    },
  ];

  const existing = await search('CUSTOM_ATTRIBUTE_DEFINITION');
  const byKey = {};
  for (const field of wanted) {
    let definition = existing.find((o) => o.custom_attribute_definition_data.key === field.key);
    if (definition) {
      console.log(`Already there: ${field.name}`);
    } else {
      const result = await square('POST', '/v2/catalog/object', {
        idempotency_key: randomUUID(),
        object: {
          type: 'CUSTOM_ATTRIBUTE_DEFINITION',
          id: `#${field.key}`,
          custom_attribute_definition_data: {
            ...field,
            allowed_object_types: ['ITEM'],
            seller_visibility: 'SELLER_VISIBILITY_READ_WRITE_VALUES',
          },
        },
      });
      definition = result.catalog_object;
      console.log(`Created: ${field.name}`);
    }
    byKey[field.key] = definition;
  }
  return byKey;
}

/* The same products `npm run dev` shows without keys, turned into real sandbox items. */
async function createSamples(fields) {
  const { sampleCatalog } = await import('../src/lib/sampleCatalog.ts');
  const items = sampleCatalog.objects.filter((o) => o.type === 'ITEM');
  const names = new Set(items.map((o) => o.item_data.name));
  if ((await search('ITEM')).some((o) => names.has(o.item_data.name))) {
    console.log('Already there: sample products');
    return;
  }

  const modeNames = { stocked: 'Stocked', mto: 'Made to order', quote: 'Quote' };
  const modes = fields.website_mode.custom_attribute_definition_data.selection_config.allowed_selections;
  const temporaryId = (id) => `#${id}`; // Square swaps these for real ids

  const objects = sampleCatalog.objects.flatMap((object) => {
    const base = { ...object, id: temporaryId(object.id), present_at_all_locations: true };
    if (object.type === 'CATEGORY') return [base];
    if (object.type === 'MODIFIER_LIST') {
      const list = object.modifier_list_data;
      const modifiers = list.modifiers.map((modifier, i) => ({
        type: 'MODIFIER',
        id: temporaryId(`${object.id}-${i}`),
        present_at_all_locations: true,
        ...modifier,
      }));
      return [{ ...base, modifier_list_data: { ...list, modifiers } }];
    }
    if (object.type !== 'ITEM') return []; // photos are uploaded below

    const values = { ...object.custom_attribute_values };
    if (values.website_mode) {
      const name = modeNames[values.website_mode.selection_uid_values[0]];
      values.website_mode = { selection_uid_values: [modes.find((mode) => mode.name === name).uid] };
    }
    const { name, description_html, categories, modifier_list_info, variations } = object.item_data;
    return [
      {
        ...base,
        custom_attribute_values: values,
        item_data: {
          name,
          description_html,
          categories: categories?.map(({ id }) => ({ id: temporaryId(id) })),
          modifier_list_info: modifier_list_info?.map((info) => ({
            modifier_list_id: temporaryId(info.modifier_list_id),
          })),
          variations: variations.map((variation) => ({
            type: 'ITEM_VARIATION',
            id: temporaryId(variation.id),
            present_at_all_locations: true,
            item_variation_data: {
              ...variation.item_variation_data,
              image_ids: undefined, // uploaded below
              item_id: temporaryId(object.id),
              pricing_type: 'FIXED_PRICING',
              track_inventory: sampleCatalog.counts.has(variation.id),
            },
          })),
        },
      },
    ];
  });

  const { id_mappings } = await square('POST', '/v2/catalog/batch-upsert', {
    idempotency_key: randomUUID(),
    batches: [{ objects }],
  });
  const realId = new Map(id_mappings.map((m) => [m.client_object_id.slice(1), m.object_id]));
  console.log(`Created: ${items.length} sample products`);

  // Items at zero are left uncounted, like a product whose stock was never entered
  const counted = [...sampleCatalog.counts].filter(([, quantity]) => quantity > 0);
  await square('POST', '/v2/inventory/changes/batch-create', {
    idempotency_key: randomUUID(),
    changes: counted.map(([id, quantity]) => ({
      type: 'PHYSICAL_COUNT',
      physical_count: {
        catalog_object_id: realId.get(id),
        location_id: SQUARE_LOCATION_ID,
        state: 'IN_STOCK',
        quantity: String(quantity),
        occurred_at: new Date().toISOString(),
      },
    })),
  });
  console.log('Created: stock counts');

  const photos = new Map(
    sampleCatalog.objects.filter((o) => o.type === 'IMAGE').map((o) => [o.id, o.image_data]),
  );
  for (const { id, item_data: data } of items) {
    const versions = data.variations.map((v) => ({ id: v.id, image_ids: v.item_variation_data.image_ids }));
    for (const owner of [{ id, image_ids: data.image_ids }, ...versions]) {
      for (const imageId of owner.image_ids ?? []) {
        await uploadPhoto(realId.get(owner.id), photos.get(imageId));
      }
    }
  }
}

async function uploadPhoto(ownerId, { url, caption }) {
  // Square doesn't take .webp, so convert (sharp comes with Astro)
  const { default: sharp } = await import('sharp');
  const file = await sharp(await readFile(new URL(`../public${url}`, import.meta.url))).jpeg().toBuffer();
  const name = basename(url, '.webp');
  const form = new FormData();
  form.append(
    'request',
    new Blob(
      [
        JSON.stringify({
          idempotency_key: randomUUID(),
          object_id: ownerId,
          image: { type: 'IMAGE', id: '#photo', image_data: { name, caption } },
        }),
      ],
      { type: 'application/json' },
    ),
  );
  form.append('file', new Blob([file], { type: 'image/jpeg' }), `${name}.jpg`);
  await square('POST', '/v2/catalog/images', form);
  console.log(`Uploaded: ${name}.jpg`);
}

async function search(type) {
  const found = [];
  let cursor;
  do {
    const page = await square('POST', '/v2/catalog/search', { object_types: [type], cursor });
    found.push(...(page.objects ?? []));
    cursor = page.cursor;
  } while (cursor);
  return found;
}

async function square(method, path, body) {
  const isForm = body instanceof FormData;
  const response = await fetch(host + path, {
    method,
    headers: {
      Authorization: `Bearer ${SQUARE_ACCESS_TOKEN}`,
      'Square-Version': '2026-11-18',
      ...(isForm ? {} : { 'Content-Type': 'application/json' }),
    },
    body: isForm ? body : body && JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) fail(`Square ${path} answered ${response.status}: ${JSON.stringify(result.errors)}`);
  return result;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
