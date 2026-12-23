import { getCollection } from 'astro:content';
import { projects as baseProjects, type Project } from '../content/portfolio/projectlist';

/** Case studies to build pages for. Drafts only show up in `npm run dev`. */
export function getCaseStudies() {
  return getCollection('caseStudies', ({ data }) => import.meta.env.DEV || !data.draft);
}

/** Map case study frontmatter to the Project shape. */
async function caseStudiesToProjects(): Promise<Project[]> {
  const entries = await getCaseStudies();
  return entries
    // author requested to hide this case study from portfolio index
    .filter(({ data }) => !data.hideFromIndex)
    .map(({ id, data }) => ({
      id: Math.abs(hashCode(id)),
      slug: id,
      title: data.title,
      displayType: data.displayType ?? 'case-study',
      shortDescription: data.summary,
      description: data.summary,
      image: data.coverImage,
      tags: data.tags,
      date: data.date,
      role: data.role,
      technologies: data.tools,
      gallery: data.gallery,
      links: data.links,
    }));
}

// simple hash for stable-ish numeric id from slug
function hashCode(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return h;
}

/** projectlist.ts entries first, then case studies. A case study replaces a list entry with the same slug. */
export async function getAllProjects(): Promise<Project[]> {
  const caseStudies = await caseStudiesToProjects();
  const caseStudySlugs = new Set(caseStudies.map((p) => p.slug));
  return [
    ...baseProjects.filter((p) => !p.slug || !caseStudySlugs.has(p.slug)),
    ...caseStudies,
  ];
}
