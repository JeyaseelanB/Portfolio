import './ProgressiveBlur.scss';

/**
 * Layered backdrop blur that fades out down the top edge of the viewport,
 * so content dissolves under the fixed header instead of cutting off.
 *
 * Two passes, not the five it started with: each one costs a full-width
 * backdrop re-blur on every scrolled frame, and the middle three were
 * carrying blur radii a tenth of an em apart that nobody could separate by
 * eye. See the stylesheet for how the mask ramps absorb them.
 */
const ProgressiveBlur = () => (
  <div className="progressive-blur" aria-hidden="true">
    <div className="progressive-blur__layer progressive-blur__layer--1" />
    <div className="progressive-blur__layer progressive-blur__layer--2" />
  </div>
);

export default ProgressiveBlur;
