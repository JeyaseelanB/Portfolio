/**
 * The reference site draws every arrow on the page with exactly two paths.
 * Both are reproduced here at their original geometry, including the stroke
 * compensation — the stroke width is specified in final rendered pixels and
 * scaled back through the viewBox, so a 16px arrow and a 28px arrow carry
 * visually identical line weights instead of the thinner/fatter pair you get
 * from a fixed `strokeWidth`.
 */

type ArrowProps = {
  /** rendered size in px */
  size?: number;
  /** rendered stroke weight in px, before viewBox compensation */
  stroke?: number;
  className?: string;
};

/**
 * The elbow arrow: a line that drops, turns right and ends in a chevron.
 * This is the one used inside buttons and beside tile names.
 *
 * `turned` mirrors it horizontally, which is how the reference points it the
 * other way rather than keeping a second path.
 */
export const ElbowArrow = ({
  size = 18,
  stroke = 1.5,
  className = '',
  turned = false,
}: ArrowProps & { turned?: boolean }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 18 18"
    fill="none"
    aria-hidden="true"
    focusable="false"
    className={className}
    style={turned ? { transform: 'scaleX(-1)' } : undefined}
  >
    <path
      d="M4.5 4.5V9c0 .597.237 1.169.659 1.591.422.422.994.659 1.591.659h7.5m-3 3 3-3-3-3"
      stroke="currentColor"
      strokeWidth={(stroke * 18) / size}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** The diagonal arrow, for anything that leaves the page. */
export const DiagonalArrow = ({ size = 20, stroke = 1.5, className = '' }: ArrowProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    focusable="false"
    className={className}
  >
    <path
      d="M8 16 16 8m-6 0h6v6"
      stroke="currentColor"
      strokeWidth={(stroke * 24) / size}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
