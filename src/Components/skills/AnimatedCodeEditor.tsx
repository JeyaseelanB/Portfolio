/* Author: Jeyaseelan B */
'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DEVELOPER_SNIPPET } from '../../data/portfolio';

/**
 * A small editor that types one object out, once.
 *
 * ── how the typing works, and why not the obvious way ────────────────────
 * The obvious build holds a character count in React state and re-renders a
 * growing substring. That is one React commit per character — around 200
 * commits for this snippet — and every one of them throws away and rebuilds
 * the syntax-highlighted spans.
 *
 * Instead the finished, highlighted code is in the DOM from the first paint,
 * and each line is revealed by a clip travelling across it: one custom
 * property per line, tweened from 100 to 0, on a `steps(n)` ease where `n`
 * is that line's character count. Stepping the clip rather than sliding it
 * is what makes it read as typing rather than as a wipe — the edge lands on
 * character boundaries. The caret is a second tween on the same ease, so it
 * sits exactly on the clip edge for every one of those steps.
 *
 * Zero React renders, six tweens, and the real text is selectable and
 * searchable the entire time.
 *
 * ── once ─────────────────────────────────────────────────────────────────
 * `once: true` on the trigger. A snippet that retypes itself every time it
 * scrolls back into view is the single most irritating thing a portfolio can
 * do, and it is the default behaviour if you forget.
 *
 * Under reduced motion none of this runs at all, which means the complete
 * code is simply there — the from-state is only ever applied inside the
 * `no-preference` branch, so there is no state in which the text is clipped
 * with nothing left to unclip it.
 */

gsap.registerPlugin(ScrollTrigger);

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** Token kinds, which are also the class suffixes in the stylesheet. */
type TokenKind = 'kw' | 'name' | 'op' | 'punc' | 'prop' | 'str' | 'plain';

type Token = { kind: TokenKind; text: string };

const t = (kind: TokenKind, text: string): Token => ({ kind, text });

const quoted = (value: string): string => `"${value}"`;

/**
 * The snippet, assembled from src/data/portfolio rather than typed out.
 *
 * It is a real, valid TypeScript object literal — if the name or the title
 * changes in the data module, the code on screen changes with it, which is
 * the only way a snippet like this stays true.
 */
const buildLines = (): Token[][] => {
  const entry = (key: string, value: string, comma: boolean): Token[] => [
    t('plain', '  '),
    t('prop', key),
    t('punc', ':'),
    t('plain', ' '),
    t('str', quoted(value)),
    ...(comma ? [t('punc', ',')] : []),
  ];

  const stack: Token[] = [
    t('plain', '  '),
    t('prop', 'stack'),
    t('punc', ':'),
    t('plain', ' '),
    t('punc', '['),
  ];
  DEVELOPER_SNIPPET.stack.forEach((item, i) => {
    if (i > 0) stack.push(t('punc', ','), t('plain', ' '));
    stack.push(t('str', quoted(item)));
  });
  stack.push(t('punc', '],'));

  return [
    [
      t('kw', 'const'),
      t('plain', ' '),
      t('name', 'developer'),
      t('plain', ' '),
      t('op', '='),
      t('plain', ' '),
      t('punc', '{'),
    ],
    entry('name', DEVELOPER_SNIPPET.name, true),
    entry('role', DEVELOPER_SNIPPET.role, true),
    stack,
    entry('focus', DEVELOPER_SNIPPET.focus, false),
    [t('punc', '};')],
  ];
};

/** Seconds per character. 24ms is a fast but still readable typist. */
const CHAR_TIME = 0.024;

const AnimatedCodeEditor = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  const lines = useMemo(buildLines, []);

  const plainText = useMemo(
    () => lines.map((line) => line.map((token) => token.text).join('')).join('\n'),
    [lines]
  );

  useIsoLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const lineEls = Array.from(root.querySelectorAll<HTMLElement>('[data-line]'));
        const caret = root.querySelector<HTMLElement>('[data-caret]');
        if (lineEls.length === 0 || !caret) return undefined;

        /* The from-state, set before paint rather than through `gsap.from`:
           `from` lets the browser paint the finished snippet for one frame
           first, and on a block this size that flash is clearly visible. */
        gsap.set(lineEls, { opacity: 0 });
        gsap.set(caret, { opacity: 0 });
        for (const line of lineEls) {
          const text = line.querySelector<HTMLElement>('[data-code]');
          if (text) gsap.set(text, { '--type': 100 });
        }

        const tl = gsap.timeline({
          scrollTrigger: { trigger: root, start: 'top 85%', once: true },
        });

        tl.set(caret, { opacity: 1 });

        for (const line of lineEls) {
          const text = line.querySelector<HTMLElement>('[data-code]');
          if (!text) continue;

          /* Measured here rather than at build time: this runs inside the
             trigger's own setup, after the webfont has settled, so the
             caret stops exactly where the glyphs do. */
          const chars = Math.max(1, Number(text.dataset.len) || 1);
          const width = text.getBoundingClientRect().width;
          const duration = Math.max(0.2, chars * CHAR_TIME);
          const ease = `steps(${chars})`;

          tl.set(line, { opacity: 1 });
          tl.set(caret, { x: text.offsetLeft, y: line.offsetTop }, '<');
          tl.to(text, { '--type': 0, duration, ease }, '<');
          tl.to(caret, { x: text.offsetLeft + width, duration, ease }, '<');
        }

        return () => {
          tl.scrollTrigger?.kill();
          tl.kill();
        };
      });

      return () => mm.revert();
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <div
      className="sk-editor"
      ref={rootRef}
      data-sk-stagger
      role="img"
      aria-label={`A code editor typing out: ${plainText.replace(/\s+/g, ' ')}`}
    >
      <div className="sk-editor__bar" aria-hidden="true">
        <span className="sk-editor__dots">
          <i />
          <i />
          <i />
        </span>
        <span className="sk-editor__file">developer.ts</span>
      </div>

      {/* `aria-hidden` on the code itself: the label above already reads the
          snippet as one sentence, and read token by token — with the line
          numbers interleaved — it is noise. */}
      {/* `data-lenis-prevent`: a monospaced block has a hard minimum width,
          so on a phone this box scrolls sideways (see `.sk-editor__body` in
          Skills.scss). Lenis hijacks the wheel for the whole page, which on a
          trackpad turned a sideways swipe over the code into a page scroll
          and left the rest of the line unreachable. The attribute tells it to
          leave this one box alone. */}
      <div className="sk-editor__body" aria-hidden="true" data-lenis-prevent>
        <div className="sk-editor__code">
          {lines.map((tokens, index) => {
            const length = tokens.reduce((total, token) => total + token.text.length, 0);
            return (
              <span className="sk-editor__line" data-line key={`line-${index}`}>
                <span className="sk-editor__num">{index + 1}</span>
                <code className="sk-editor__text" data-code data-len={length}>
                  {tokens.map((token, i) => (
                    <span className={`sk-tk sk-tk--${token.kind}`} key={`tk-${index}-${i}`}>
                      {token.text}
                    </span>
                  ))}
                </code>
              </span>
            );
          })}
          <span className="sk-editor__caret" data-caret />
        </div>
      </div>
    </div>
  );
};

export default AnimatedCodeEditor;
