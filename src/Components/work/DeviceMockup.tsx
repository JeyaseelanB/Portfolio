/* Author: Jeyaseelan B */
'use client';

import Image, { type StaticImageData } from 'next/image';
import './DeviceMockup.scss';

export type DeviceKind = 'desktop' | 'mobile' | 'tablet';

type DeviceMockupProps = {
  kind: DeviceKind;
  shot: StaticImageData;
  /** Project name — the alt text is built from it. */
  title: string;
  /** `sizes` hint; wrong values here are the usual cause of a blurry mockup. */
  sizes: string;
  /** Shown in the desktop frame's address bar. Derived from the live URL. */
  host?: string;
  className?: string;
};

/**
 * One device, drawn as a minimal frame around a real screenshot.
 *
 * Two things are deliberate and worth not undoing:
 *
 *  1. The screen's `aspect-ratio` comes from the screenshot's own intrinsic
 *     dimensions, not from a tidy constant. A phone capture is 390x844 and a
 *     desktop capture is roughly 2:1, and forcing either into the other's box
 *     is exactly the "stretched desktop screenshot in a phone frame" this was
 *     built to avoid. It also means the box is reserved before the image
 *     arrives, so nothing shifts as they load.
 *  2. The frame is a few hairlines and a bar — no gradient bezel, no drop
 *     shadow stack, no glass. The screenshot is the thing being shown; a
 *     heavy frame competes with it.
 *
 * `data-wk` is the entrance timeline's handle on this element (see
 * src/lib/workMotion.ts).
 */
const DeviceMockup = ({ kind, shot, title, sizes, host, className = '' }: DeviceMockupProps) => {
  const label =
    kind === 'desktop'
      ? `${title} — desktop interface`
      : `${title} — ${kind} interface, captured at a real ${kind} viewport`;

  return (
    <div className={`device device--${kind} ${className}`.trim()} data-wk={kind}>
      {kind === 'desktop' ? (
        <div className="device__bar" aria-hidden="true">
          <span className="device__dots">
            <i />
            <i />
            <i />
          </span>
          {host ? <span className="device__url">{host}</span> : null}
        </div>
      ) : null}

      {kind === 'mobile' ? <span className="device__notch" aria-hidden="true" /> : null}

      <div
        className="device__screen"
        style={{ aspectRatio: `${shot.width} / ${shot.height}` }}
      >
        <Image src={shot} alt={label} className="device__shot" fill sizes={sizes} />
      </div>
    </div>
  );
};

/** `https://studio-zeta-six-35.vercel.app/` -> `studio-zeta-six-35.vercel.app` */
export const hostOf = (url: string): string => {
  try {
    return new URL(url).host;
  } catch {
    return '';
  }
};

export default DeviceMockup;
