/* Author: Jeyaseelan B */
import type { Metadata } from 'next';
import Link from 'next/link';
import PageChrome from '../src/Components/PageChrome/PageChrome';
import { PROJECTS } from '../src/data/projects';
import './not-found.scss';

/**
 * The 404 page.
 *
 * Next ships a default for this and the default is a dead end: the whole
 * document is the string "404 This page could not be found." on a white page,
 * with the root layout's title still attached and not one link out of it.
 * Measured against the export — `hasLinkHome: false`. A visitor who mistypes a
 * case-study slug, or follows a link from before the slugs settled, lands
 * somewhere with no navigation, no header and no way back except the browser's
 * own Back button.
 *
 * So this is the same page furniture as every other route — `PageChrome` brings
 * the header, the footer and the two scroll affordances, and the header's nav
 * is route-aware, so every link in it resolves to `/#section` from here rather
 * than scrolling at a page that has no sections. Below that, the thing the
 * visitor most likely wanted: the six case studies, by name.
 *
 * Nothing here uses `data-reveal`. A 404 is the one page where the content
 * must be on screen whatever else failed — including the reveal observer that
 * would otherwise be holding it at opacity 0.
 */
export const metadata: Metadata = {
  title: 'Page not found',
  /* A 404 that gets indexed competes with the real pages for the same terms.
     Next sets the HTTP status for the route; this covers the crawlers that
     read the markup rather than the status line. */
  robots: { index: false, follow: true },
};

const NotFound = () => (
  <PageChrome>
    <section className="nf section">
      <div className="container nf__inner">
        <p className="micro-label nf__code">Error 404</p>

        <h1 className="section-title nf__title">
          That page <span className="accent-word">does not exist</span>.
        </h1>

        <p className="nf__copy">
          The address you followed is not a page on this site. It may have been a
          typo, or a link to something that has since been renamed.
        </p>

        <div className="nf__actions">
          <Link href="/" className="btn btn--primary">
            Back to home
          </Link>
          <Link href="/#work" className="btn btn--outline">
            See the work
          </Link>
        </div>

        {/* The most useful thing a 404 on this site can do: a mistyped or
            renamed slug is overwhelmingly the way anyone gets here, and the
            complete list of real ones is six items long. */}
        <nav className="nf__projects" aria-labelledby="nf-projects-head">
          <p className="micro-label nf__projects-head" id="nf-projects-head">
            Case studies
          </p>
          <ul className="nf__list" role="list">
            {PROJECTS.map((project) => (
              <li key={project.slug}>
                <Link href={`/work/${project.slug}`} className="nf__link">
                  <span className="nf__link-num">{project.num}</span>
                  <span className="nf__link-title">{project.title}</span>
                  <span className="nf__link-category">{project.category}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  </PageChrome>
);

export default NotFound;
