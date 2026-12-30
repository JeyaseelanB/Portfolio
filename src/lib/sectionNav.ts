/* Author: Jeyaseelan B */
'use client';

import { usePathname } from 'next/navigation';
import type { MouseEvent } from 'react';
import { scrollToSection } from './scroll';

/**
 * Every nav target on this site is a section of the home page, so what a nav
 * link *is* depends on which route the reader is standing on.
 *
 * On "/" the sections are present, so a link is a scroll: swallow the default
 * and hand the id to Lenis. On a case study at /work/<slug> there is no
 * `#about` in the document, so the identical link has to be a real navigation
 * to `/#about` and the browser must be left alone to follow it — calling
 * preventDefault there is what makes a nav bar that silently does nothing on
 * every page but the home page.
 *
 * Both the header and the footer render the same list, which is why this is a
 * hook rather than a line copied into each of them.
 */
export const useSectionNav = () => {
  const pathname = usePathname();
  const onHome = pathname === '/';

  /** `#about` at home, `/#about` from anywhere else. */
  const hrefFor = (id: string) => {
    if (id === 'home') return onHome ? '#home' : '/';
    return onHome ? `#${id}` : `/#${id}`;
  };

  /**
   * Returns true when it handled the click itself (so a caller with extra work
   * to do knows whether the navigation is still going to happen).
   */
  const onNavClick = (id: string, event: MouseEvent<HTMLAnchorElement>) => {
    if (!onHome) return false;
    event.preventDefault();
    scrollToSection(id);
    return true;
  };

  return { onHome, hrefFor, onNavClick };
};
