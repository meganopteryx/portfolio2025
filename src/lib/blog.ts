import { getCollection } from 'astro:content';
import { getCaseStudies } from './buildProjectIndex';

export interface BlogItem {
  title: string;
  date: string;
  summary?: string;
  tags?: string[];
  coverImage?: string;
  href: string;
  isCaseStudy: boolean;
}

/** Posts to build pages for. Drafts only show up in `npm run dev`. */
export function getPosts() {
  return getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
}

/** Everything listed on /blog and in the RSS feed: posts and case studies, newest first. */
export async function getBlogItems(): Promise<BlogItem[]> {
  const posts = await getPosts();
  const caseStudies = (await getCaseStudies()).filter(({ data }) => !data.hideFromIndex);

  return [
    ...posts.map(({ id, data }) => ({ ...data, href: `/blog/${id}`, isCaseStudy: false })),
    ...caseStudies.map(({ id, data }) => ({ ...data, href: `/case-studies/${id}`, isCaseStudy: true })),
  ].sort((a, b) => b.date.localeCompare(a.date));
}
