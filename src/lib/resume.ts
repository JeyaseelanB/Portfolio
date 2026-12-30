/* Author: Jeyaseelan B */

/**
 * The resume download, in one place.
 *
 * The `download` attribute on an `<a>` is advisory: Chrome and Edge will
 * happily ignore it for a same-origin PDF and open their built-in viewer
 * instead, which is not what "Download Resume" promises. Fetching the file and
 * handing the browser a blob URL with an explicit filename is the only form
 * that reliably saves.
 *
 * This lived inside Header as a closure over `closeMenu`. The Experience
 * section's closing block needs exactly the same behaviour, and the one thing
 * worse than a 20-line download dance is two copies of it drifting apart — so
 * the behaviour moved here and the menu-closing stayed in the header, where it
 * belongs.
 *
 * Every path still ends in a download: if `fetch` or `createObjectURL` is
 * missing the handler returns without calling `preventDefault`, so the plain
 * `href` + `download` on the link does the job, and a failed fetch falls back
 * to opening the file in a new tab. There is no branch that silently does
 * nothing.
 */
import type { MouseEvent } from 'react';
import { RESUME_FILENAME, RESUME_PATH } from '../data/portfolio';

export const downloadResume = async (event: MouseEvent<HTMLAnchorElement>): Promise<void> => {
  if (typeof fetch !== 'function' || typeof URL.createObjectURL !== 'function') return;
  event.preventDefault();

  try {
    const res = await fetch(RESUME_PATH);
    if (!res.ok) throw new Error(`Failed to fetch resume: ${res.status}`);
    const blobUrl = URL.createObjectURL(await res.blob());

    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = RESUME_FILENAME;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  } catch {
    // Fall back to the plain link behaviour if the fetch is blocked.
    window.open(RESUME_PATH, '_blank', 'noopener,noreferrer');
  }
};
