'use client';

import { Reveal } from '../Reveal/Reveal';
import { ElbowArrow } from '../Icon/Arrows';

type EyebrowProps = {
  children: React.ReactNode;
  /** Drop the welded arrow square — only for the rare label that stands alone. */
  bare?: boolean;
};

/**
 * The section mark: a 28px-tall mono chip at 12/18 uppercase on a 6% ink
 * fill, with a 28×28 square carrying an elbow arrow welded to its right.
 *
 * This pair, sitting against a headline roughly four times its size, is the
 * most repeated rhythm on the reference site — it opens every section. It
 * replaced a `[ 01 ]` bracket label in the accent colour, which was doing
 * the same job in the previous design's voice.
 *
 * The chip and the square reveal as separate elements so the observer
 * staggers them left to right, the way it orders everything else.
 */
const Eyebrow = ({ children, bare = false }: EyebrowProps) => (
  <div className="section-eyebrow">
    <Reveal as="span" kind="pop" className="section-label">
      {children}
    </Reveal>
    {bare ? null : (
      <Reveal kind="pop" className="section-eyebrow__arrow" aria-hidden="true">
        <ElbowArrow size={18} stroke={1.2} />
      </Reveal>
    )}
  </div>
);

export default Eyebrow;
