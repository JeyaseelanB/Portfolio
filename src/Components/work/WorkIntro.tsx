/* Author: Jeyaseelan B */
'use client';

import { DiagonalArrow } from '../Icon/Arrows';
import { Reveal } from '../Reveal/Reveal';
import { MaskedWords } from './ProjectParts';

/**
 * The section opening.
 *
 * Deliberately not a card, not a centred block and not the same eyebrow +
 * sentence-case heading every other section on the page opens with: this is
 * the one place the site is allowed an editorial display voice, because what
 * follows it is six full-screen compositions and a modest heading in front of
 * them reads as an accident.
 *
 * Everything that moves here is the existing reveal system — `data-reveal`
 * plus the page's one IntersectionObserver — except the masked heading, which
 * is a clip box per word and no JavaScript at all. The showcases below bring
 * their own GSAP; the intro does not need it.
 *
 * The count is derived, never typed. A seventh project appears in the data and
 * this says seven.
 */
const WorkIntro = ({ count }: { count: number }) => (
  <div className="container wk-intro">
    <div className="wk-intro__top">
      {/* The one oversized arrow the brief asks for. It is a link to nothing —
          it points at the work below it — so it is decoration, and marked as
          such rather than given a fake destination. */}
      <Reveal kind="pop" className="wk-intro__arrow" aria-hidden="true">
        <DiagonalArrow size={64} stroke={1.1} />
      </Reveal>
    </div>

    {/* `data-reveal="words"` hands this to the page's own reveal observer;
        Work.scss keys the per-word rise off `--i` the same way reveal.scss
        does for every other heading on the site. The masked words are hidden
        from assistive tech, so the heading's real name is the span beside
        them. */}
    <h2 className="wk-intro__title" data-reveal="words">
      <span className="wk-sr">Projects.</span>
      {/* The stop sits inside the line rather than beside it. As a sibling it
          was laid out against the *grid column* the line established rather
          than against the word it is supposed to follow, so it floated clear
          of the S. */}
      <span className="wk-intro__line wk-intro__line--last">
        <MaskedWords text="Projects" mark={undefined} />
        <span className="wk-intro__stop" aria-hidden="true">
          .
        </span>
      </span>
    </h2>

    <Reveal kind="line-x" className="wk-intro__rule" aria-hidden="true" />

    <div className="wk-intro__foot">
      <Reveal as="p" className="wk-intro__lede">
        A collection of digital experiences built with creativity, technology and attention to
        detail.
      </Reveal>

      <Reveal as="p" kind="wipe" className="wk-intro__count">
        <strong>{String(count).padStart(2, '0')}</strong>
        <span>Projects</span>
      </Reveal>
    </div>
  </div>
);

export default WorkIntro;
