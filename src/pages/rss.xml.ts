import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getBlogItems } from '../lib/blog';

export async function GET(context: APIContext) {
  const items = await getBlogItems();

  return rss({
    title: 'From the Workshop | Meganopteryx Design',
    description: "Project write-ups and case studies from Megan Kossa's workshop.",
    site: context.site!,
    trailingSlash: false,
    items: items.map((item) => ({
      title: item.title,
      link: item.href,
      pubDate: new Date(item.date),
      description: item.summary,
      categories: item.tags,
    })),
  });
}
