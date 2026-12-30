/* Author: Jeyaseelan B */
import type { MetadataRoute } from 'next';
import { SITE_URL } from '../src/data/portfolio';
import { PROJECTS } from '../src/data/projects';

/**
 * Next writes this to /sitemap.xml at build time, which works under
 * `output: 'export'` because every URL it lists is known statically.
 *
 * The home page's sections are fragments of one document, so they are
 * deliberately not listed — a sitemap of `#about`, `#work`, `#skills` tells a
 * crawler nothing it does not already get from the page itself. The case
 * studies are real URLs and are the only reason this file needs to exist.
 */
/* Under `output: 'export'` a metadata route is still treated as a Route
   Handler, and Next refuses to build one without being told it never varies
   per request — "export const dynamic = force-static ... not configured on
   route /sitemap.xml". Nothing in here reads a request, so saying so is just
   making the existing fact explicit. */
export const dynamic = 'force-static';

const sitemap = (): MetadataRoute.Sitemap => [
  {
    /* With the trailing slash, because that is what the canonical tag says.
       `alternates: { canonical: '/' }` in app/layout.tsx resolves against
       `metadataBase` to "<origin>/", and this listed "<origin>" — the same
       page under two spellings, one in the sitemap and one in the markup it
       points at. Crawlers treat those as separate URLs to reconcile. */
    url: `${SITE_URL}/`,
    changeFrequency: 'monthly',
    priority: 1,
  },
  ...PROJECTS.map(({ slug }) => ({
    url: `${SITE_URL}/work/${slug}`,
    changeFrequency: 'yearly' as const,
    priority: 0.8,
  })),
];

export default sitemap;
