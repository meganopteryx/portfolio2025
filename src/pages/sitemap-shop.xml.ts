import type { APIContext } from 'astro';
import { getProducts, SHOP_CACHE, SHOP_CACHE_HEADER } from '../lib/products';

export const prerender = false;

/* If Square is down this answers with an error, and search engines keep the copy they have. */
export async function GET({ site }: APIContext) {
  const products = (await getProducts()) ?? [];
  const urls = products.map(({ slug }) => `<url><loc>${new URL(`/shop/${slug}`, site)}</loc></url>`);

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml', [SHOP_CACHE_HEADER]: SHOP_CACHE } },
  );
}
