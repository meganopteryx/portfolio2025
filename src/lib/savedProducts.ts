/* The last product list that loaded, kept in Netlify Blobs for when Square is down.
   Each deploy has its own copy, so a preview's sandbox products can't reach the live site.
   Trouble with the copy is only logged; it should never break a page by itself. */
import { getDeployStore } from '@netlify/blobs';
import type { Product } from './products';

const KEY = 'products';

export async function saveProducts(products: Product[]): Promise<void> {
  if (import.meta.env.DEV) return; // Netlify Blobs isn't there in `npm run dev`
  try {
    await getDeployStore('shop').setJSON(KEY, products);
  } catch (error) {
    console.error('Could not save the product list:', error);
  }
}

export async function loadSavedProducts(): Promise<Product[] | null> {
  if (import.meta.env.DEV) return null;
  try {
    return await getDeployStore('shop').get(KEY, { type: 'json' });
  } catch (error) {
    console.error('Could not read the saved product list:', error);
    return null;
  }
}
