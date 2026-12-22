/* Author: Jeyaseelan B */
'use client';

import SteelPanelOverlay from './SteelPanelOverlay';
import HeroPortrait from './HeroPortrait';

/**
 * The hero plate's visual stack, split at the seam where the scroll-shatter
 * needs to cut it.
 *
 * `HeroAtmosphere` is the light in the box: drifting smoke, the teal
 * reflection in the upper left, and the crimson backlight mass the subject is
 * lit by. `HeroPlateFace` is the solid matter: the portrait cutout and the
 * machined steel panels over it.
 *
 * They are separate because the two are not always clipped together. The
 * desktop shatter gives every shard its own copy of both, so a flying plate
 * carries its own lighting. The stacked mobile layout cannot: there the
 * shatter is scoped to the portrait band, while the atmosphere has to keep
 * washing the whole plate including the copy below it — so the light is
 * rendered once, at container level, and only the face is cut into shards.
 *
 * Because the shards tile their box exactly, both arrangements composite to
 * the identical image at rest; they only differ once the plate is in flight.
 *
 * Neither is wrapped in an element of its own. A wrapper opens a stacking
 * context, which would cut these layers' `mix-blend-mode` off from the
 * backdrop they have to blend against.
 */
export const HeroAtmosphere = () => (
  <>
    <span className="hero__smoke hero__smoke--1" />
    <span className="hero__smoke hero__smoke--2" />
    <span className="hero__reflection" />
    <span className="hero__portrait-backlight" />
  </>
);

type HeroPlateFaceProps = {
  /** keeps each copy's SVG gradient ids unique — see SteelPanelOverlay. */
  idSuffix?: string;
  /** the one copy that is not clipped into a shard names the subject. */
  decorative?: boolean;
  /**
   * Draw the machined steel panels over the portrait.
   *
   * False on the stacked mobile layout. The panel geometry is authored for a
   * landscape plate with the subject off to one side; squeezed into the
   * near-square portrait band of a phone, the same seams converge straight
   * across the face — three borders crossing the eyes and jaw. There is no
   * version of that geometry that reads as structure at that size, so the
   * phone gets the cutout lit by the crimson backlight alone, which is the
   * same scene the panels were sitting in front of.
   */
  glass?: boolean;
};

export const HeroPlateFace = ({
  idSuffix = '',
  decorative = true,
  glass = true,
}: HeroPlateFaceProps) => (
  <>
    <HeroPortrait decorative={decorative} />
    {glass ? (
      <div className="hero__glass">
        <SteelPanelOverlay idSuffix={idSuffix} />
      </div>
    ) : null}
  </>
);
