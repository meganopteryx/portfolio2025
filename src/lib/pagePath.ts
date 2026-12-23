/**
 * The public path of a page, e.g. "/about". In production builds Astro reports
 * the path of the generated file ("/about.html"), so strip that back off.
 */
export function pagePath(url: URL): string {
  return url.pathname.replace(/(\/index)?\.html$/, '') || '/';
}
