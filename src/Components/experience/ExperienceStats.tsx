/* Author: Jeyaseelan B */
'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  EXPERIENCE,
  JOURNEY_START_YEAR,
  formatDuration,
  splitDuration,
  totalExperienceMonths,
} from '../../data/portfolio';
import { useLiveMonth } from '../../lib/experienceMotion';

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

gsap.registerPlugin(ScrollTrigger);

type CounterProps = {
  value: number;
  /** Zero-pad to this many digits — `02` reads as a count, `2` reads as a typo. */
  pad?: number;
};

/**
 * A number that counts up to itself the first time it reaches the fold.
 *
 * The finished value is what React renders, so the static HTML, a visitor with
 * JavaScript off and a visitor under reduced motion all see the real figure
 * immediately. The effect only ever winds it back and plays it forward, and it
 * writes `textContent` directly rather than driving a state update per frame —
 * at 60fps over 1.6s that would otherwise be ~96 renders of this subtree for
 * an animation React has no opinion about.
 *
 * `hasRun` is not a micro-optimisation. `value` changes once shortly after
 * mount, when `useLiveMonth` swaps the pinned month for the real one; without
 * the latch a visitor who had already scrolled past would watch the counter
 * reset to zero and climb again for no reason they could see.
 */
const Counter = ({ value, pad = 0 }: CounterProps) => {
  const ref = useRef<HTMLSpanElement>(null);
  const hasRun = useRef(false);
  const text = String(value).padStart(pad, '0');

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (hasRun.current) {
      el.textContent = text;
      return undefined;
    }

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const proxy = { n: 0 };
        el.textContent = String(0).padStart(pad, '0');

        gsap.to(proxy, {
          n: value,
          duration: 1.6,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 92%', once: true },
          onUpdate: () => {
            el.textContent = String(Math.round(proxy.n)).padStart(pad, '0');
          },
          onComplete: () => {
            hasRun.current = true;
            el.textContent = text;
          },
        });
      });

      return () => mm.revert();
    }, el);

    return () => {
      ctx.revert();
      /* React still believes this node holds `text`; a reverted tween would
         otherwise leave whatever frame it stopped on sitting in the DOM. */
      el.textContent = text;
    };
  }, [value, pad, text]);

  return (
    <span className="xp-stat__num" ref={ref}>
      {text}
    </span>
  );
};

/**
 * The three figures under the heading.
 *
 * Every one of them is derived — the duration from the employment dates, the
 * count from the length of the data, the year from the earliest start — so
 * there is nothing here to update when a role is added, and nothing here that
 * can disagree with the timeline below it. No achievement or project totals:
 * the brief rules them out and the repository has no honest source for them.
 *
 * The duration recomputes against the real clock once mounted; see
 * `useLiveMonth` for why it cannot simply read it during render.
 */
const ExperienceStats = () => {
  const month = useLiveMonth();
  const months = totalExperienceMonths(month);
  const { years, months: rest } = splitDuration(months);

  return (
    <dl className="xp-stats" data-xp="stats">
      {/* dt before dd, as the spec requires; the stylesheet reverses the pair
          visually so the figure leads and its label sits under it. */}
      <div className="xp-stat xp-stat--accent">
        <dt className="xp-stat__label">Professional experience</dt>
        <dd className="xp-stat__value">
          {/* "2 Yrs 10 Mos" is a layout, not a sentence: read out as the four
              separate runs it is drawn from it becomes nonsense. The spoken
              form is the full one. */}
          <span className="sr-only">{formatDuration(months)}</span>
          <span className="xp-stat__group" aria-hidden="true">
            <Counter value={years} />
            <span className="xp-stat__unit">Yrs</span>
            <Counter value={rest} />
            <span className="xp-stat__unit">Mos</span>
          </span>
        </dd>
      </div>

      <div className="xp-stat">
        <dt className="xp-stat__label">Companies</dt>
        <dd className="xp-stat__value">
          <Counter value={EXPERIENCE.length} pad={2} />
        </dd>
      </div>

      <div className="xp-stat">
        <dt className="xp-stat__label">Journey started</dt>
        {/* The one figure that is not counted. Winding a year up from zero
            spins through two thousand meaningless values to land on a number
            nobody was ever in doubt about; it slides out of a mask instead,
            which is the same gesture the heading above it uses. */}
        <dd className="xp-stat__value">
          <span className="xp-mask">
            <span className="xp-mask__inner xp-stat__num" data-xp-line>
              {JOURNEY_START_YEAR}
            </span>
          </span>
        </dd>
      </div>
    </dl>
  );
};

export default ExperienceStats;
