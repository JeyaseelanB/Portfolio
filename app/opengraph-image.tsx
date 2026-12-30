/* Author: Jeyaseelan B */
import { ImageResponse } from 'next/og';
import { PERSON } from '../src/data/portfolio';

/**
 * The social sharing card.
 *
 * The site declared `twitter: { card: 'summary_large_image' }` and an
 * `openGraph` block with no image in it, which is the one combination that
 * looks worse than having neither: every platform that honours the card type
 * reserves the space for a 1200x630 picture and then renders an empty frame
 * with the title underneath. Nothing on the site filled that frame — there was
 * no opengraph-image, and the icons are 512px squares, which a wide card
 * letterboxes.
 *
 * Next renders this to a static PNG at build time and wires the meta tags up
 * itself, so it costs the export one file and the client nothing. `next/og`
 * runs only in the build.
 *
 * Nothing here is invented: the name, the initials and the title are the same
 * strings the page itself is built from, and the palette is the hero's own —
 * #08090d ground, the site accent on the mark and the rule. It is deliberately
 * typeset rather than illustrated, because a card has to survive being shown
 * at thumbnail size in a chat window.
 *
 * ── two satori constraints this file is shaped by ───────────────────────
 *  1. Every element with more than one child needs an explicit `display`.
 *     Satori implements a subset of CSS and does not default to block
 *     layout; without it the build fails with "Expected <div> to have
 *     explicit display: flex or display: none". Every div below says so,
 *     including the single-child ones, so adding a sibling to any of them
 *     later cannot break the build.
 *  2. There is no cascade and there are no custom properties, so the two
 *     colours are literals rather than `var(--accent)`, which would resolve
 *     to nothing here.
 */
export const runtime = 'nodejs';

/* Under `output: 'export'` a metadata route is still compiled as a Route
   Handler, and Next refuses to build one without being told it never varies
   per request — the identical requirement app/sitemap.ts carries, and for the
   identical reason: nothing in here reads a request, so declaring it is just
   making the existing fact explicit. Without it the build fails outright with
   "export const dynamic = force-static ... not configured on route
   /opengraph-image". */
export const dynamic = 'force-static';

export const alt = `${PERSON.name} — ${PERSON.title} and Frontend Developer`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Kept in step with `--accent` in src/styles/main.scss by hand — see note 2. */
const ACCENT = '#ffd21a';
const GROUND = '#08090d';

const Image = () =>
  new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: '100%',
          height: '100%',
          background: GROUND,
          padding: '72px 80px',
          fontFamily: 'sans-serif',
          color: '#ffffff',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 56,
              height: 56,
              borderRadius: 14,
              background: ACCENT,
              color: GROUND,
              fontSize: 26,
              fontWeight: 700,
            }}
          >
            {PERSON.initials}
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: 22,
              letterSpacing: 4,
              color: 'rgba(255,255,255,0.55)',
            }}
          >
            PORTFOLIO
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ display: 'flex', fontSize: 88, fontWeight: 700, lineHeight: 1 }}>
            {PERSON.name}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <div style={{ display: 'flex', width: 64, height: 3, background: ACCENT }} />
            <div style={{ display: 'flex', fontSize: 34, color: 'rgba(255,255,255,0.78)' }}>
              {PERSON.title} / Frontend Developer
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', fontSize: 24, color: 'rgba(255,255,255,0.5)' }}>
          React.js · Next.js · TypeScript
        </div>
      </div>
    ),
    size
  );

export default Image;
