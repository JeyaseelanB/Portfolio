/* Author: Jeyaseelan B */
'use client';

import { useState, useEffect, useRef, useCallback, type MouseEvent } from 'react';
import Link from 'next/link';
import { FaDownload, FaTimes } from 'react-icons/fa';
import { scrollToY, getDocumentTop, getSectionTop, HEADER_OFFSET } from '../../lib/scroll';
import { lockScroll } from '../../lib/scrollLock';
import { useSectionNav } from '../../lib/sectionNav';
import MagneticButton from '../animations/MagneticButton';
import {
  NAV_LINKS,
  SECTION_LINKS,
  PERSON,
  RESUME_FILENAME,
  RESUME_PATH,
} from '../../data/portfolio';
import { downloadResume } from '../../lib/resume';
import './Header.scss';

/* The bar is chrome that travels over a light page and over dark set-pieces
   alike, so rather than have every section announce itself to the header, the
   header asks the page what is underneath it: one hit-test at its own
   centre-top, and `data-tone="dark"` on the <header> whenever that lands
   inside a dark subtree. Every colour token the bar paints with re-resolves
   under that attribute, so the inversion needs no CSS of its own beyond the
   colour transitions already in Header.scss.

   The bar covers its own sample point, so it has to step out of the way for
   the test. `pointer-events` is not a layout property and it is restored
   inside the same task — before the browser can lay out, hit-test or paint —
   so nothing observable changes; it only takes the whole header subtree,
   including the open drawer and its overlay, out of this one measurement. */
const TONE_SAMPLE_Y = 31;

const isOverDarkSection = (header: HTMLElement | null) => {
  if (!header) return false;

  const restore = header.style.pointerEvents;
  header.style.pointerEvents = 'none';
  const under = document.elementFromPoint(window.innerWidth / 2, TONE_SAMPLE_Y);
  header.style.pointerEvents = restore;

  // null when the point falls outside the viewport — e.g. a zero-height window
  return !!under?.closest('[data-tone="dark"]');
};

/**
 * The navigation bar: a rounded glass pill holding the JB monogram and
 * wordmark on the left, the six section links centred, and Resume + Let's Talk
 * on the right.
 *
 * It briefly became a flat uppercase slash-separated row with no surface at
 * all. That version is gone. Two things are worth keeping from the detour and
 * are still here: the monogram, and the fact that every link in the list is a
 * real section of this page — the flat version carried BLOG and FUN borrowed
 * from a reference site, which scrolled to nothing.
 */
const Header = () => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [overDark, setOverDark] = useState(false);
  /* Where the sliding active indicator sits, in pixels inside the nav rail.
     `null` means "nothing is active here" — a case study, or the drawer, both
     of which hide the indicator rather than parking it at zero. */
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const navRailRef = useRef<HTMLDivElement>(null);
  const isProgrammaticScrollRef = useRef(false);
  const scrollEndTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const correctionTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const hamburgerRef = useRef<HTMLButtonElement>(null);
  const lastSyncedSectionRef = useRef<string | null>(null);

  /* `onHome` decides whether a nav link scrolls or navigates; `hrefFor`
     spells the target accordingly. Both live in src/lib/sectionNav because the
     footer renders the same list and needs the same rule. The scroll itself is
     handled locally rather than through the hook's `onNavClick`, because this
     bar has work to do around it — the spy lock and the re-measure below. */
  const { onHome, hrefFor } = useSectionNav();

  useEffect(() => {
    /* The scroll-spy and the hash writer assume the home page's sections
       exist. On a case study they do not: the spy would find nothing and park
       the active marker on 'home' — wrong, because no nav item is active
       there — and the hash writer would rewrite /work/<slug> into
       /work/<slug>#home. The bar still has to know its own tone, so that
       half runs on both routes. */
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
      // ahead of the programmatic-scroll guard: the bar still crosses in and
      // out of dark sections during a nav jump, and it should be the right
      // colour when it lands
      setOverDark(isOverDarkSection(headerRef.current));

      if (!onHome || isProgrammaticScrollRef.current) return;

      const scrollPos = window.scrollY + HEADER_OFFSET + 40;
      for (const { id } of SECTION_LINKS) {
        const el = document.getElementById(id);
        if (el) {
          const top = getDocumentTop(el);
          const bottom = top + el.offsetHeight;
          if (scrollPos >= top && scrollPos < bottom) {
            setActiveSection(id);
            break;
          }
        }
      }
    };

    if (!onHome) setActiveSection('');
    handleScroll();

    /* ── why the tone is sampled more than once ──────────────────────────
       `isOverDarkSection` hit-tests the page at a single point, and until
       this redesign that only ever mattered after a scroll — the first screen
       was light, so the bar's default light tone was already correct when it
       mounted and nothing was riding on the mount-time sample being right.

       The hero is a dark set-piece now, so that sample decides the very first
       thing a visitor sees. It is taken from an effect, which means it can
       land before layout has finished settling — a webfont arriving, a lazy
       chunk committing — and a sample taken a frame early reads the page as
       light and leaves a light bar sitting on a near-black hero until the
       visitor happens to scroll.

       Two more samples close that window: one on the next frame, and one when
       the font set reports ready, which is the point at which the layout
       above the fold stops moving. Both are the same cheap hit test, both are
       idempotent, and both are cancelled on unmount. */
    const frame = window.requestAnimationFrame(handleScroll);
    let cancelled = false;
    const afterFonts = () => {
      if (!cancelled) handleScroll();
    };
    document.fonts?.ready.then(afterFonts).catch(() => {});

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [onHome]);

  /* Keep the address bar in step with the section the reader is actually in.
     This has to be an effect, not part of the scroll handler: Next patches
     `window.history`, so `replaceState` updates the Router. Called from inside
     a `setActiveSection` updater it ran during Header's render, and React
     rejected it — "Cannot update a component (Router) while rendering a
     different component (Header)". Running it after commit keeps render pure,
     and makes this the single place the hash is written. */
  useEffect(() => {
    if (!onHome) return;
    // Adopt the arrival state rather than rewriting it on the first commit:
    // `activeSection` is still at its 'home' default then, so writing the hash
    // would strip a deep link (/#about -> /) before the scroll handler has
    // resolved where the visitor actually is. Tracking the last-synced value
    // rather than a has-run flag also makes this correct under StrictMode,
    // which mounts effects twice — the second pass still sees 'home' and
    // exits, where a boolean flag would have let it through and stripped the
    // hash anyway.
    if (lastSyncedSectionRef.current === null) {
      lastSyncedSectionRef.current = activeSection;
      return;
    }
    if (lastSyncedSectionRef.current === activeSection) return;
    lastSyncedSectionRef.current = activeSection;

    const desired = activeSection === 'home' ? '' : `#${activeSection}`;
    if (window.location.hash === desired) return;
    window.history.replaceState(
      null,
      '',
      desired || `${window.location.pathname}${window.location.search}`
    );
  }, [activeSection, onHome]);

  /* ── the active indicator ──────────────────────────────────────────────
     The pill that slides between nav items has to be ONE element — that is
     what makes it slide rather than fade from one item to the next — so its
     position cannot come from CSS. It is measured instead, off the active
     link's own box inside the rail.

     Three things invalidate the measurement and all three are watched: the
     active section changing (the obvious one), the rail resizing (a window
     resize, and more importantly the webfont arriving, which changes every
     label's width after first paint), and the drawer opening, where the row
     becomes a column and the indicator stands down entirely. */
  const measureIndicator = useCallback(() => {
    const rail = navRailRef.current;
    if (!rail) return;
    const active = rail.querySelector<HTMLElement>('.header__nav-link--active');
    /* `offsetWidth` is 0 for a link inside the closed drawer — the panel is
       `visibility: hidden` at that breakpoint — and parking the pill at zero
       width is the one state that reads as a rendering fault rather than as
       nothing. */
    if (!active || active.offsetWidth === 0) {
      setIndicator(null);
      return;
    }
    setIndicator({ left: active.offsetLeft, width: active.offsetWidth });
  }, []);

  useEffect(() => {
    measureIndicator();
    const rail = navRailRef.current;
    if (!rail) return undefined;

    window.addEventListener('resize', measureIndicator);
    const observer = new ResizeObserver(measureIndicator);
    observer.observe(rail);
    return () => {
      window.removeEventListener('resize', measureIndicator);
      observer.disconnect();
    };
  }, [measureIndicator, activeSection, menuOpen, onHome]);

  useEffect(
    () => () => {
      if (scrollEndTimerRef.current) clearTimeout(scrollEndTimerRef.current);
      correctionTimersRef.current.forEach(clearTimeout);
    },
    []
  );

  /* ── Escape, and the focus trap ────────────────────────────────────────
     The open drawer is modal in every way that matters: it covers the page,
     it holds a scroll lock, and the only way back to the content is to close
     it. So Tab has to stay inside it. Measured before this existed: twelve
     tabs from the open drawer walked out of the panel and into the bar
     underneath it, which a sighted keyboard user experiences as the focus
     ring vanishing behind an opaque sheet.

     The trap is a wrap at the ends of the panel's own tabbable list rather
     than an `inert` on everything else: `inert` would also have to be put
     back on unmount and on every route change, and a stale `inert` on the
     page is a far worse failure than a missing wrap. */
  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeMenu();
        return;
      }
      if (e.key !== 'Tab') return;

      const panel = document.getElementById('primary-nav');
      if (!panel) return;
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
        /* A link inside the closed half of the panel has no box, and sending
           focus to something with no box is sending it nowhere. */
      ).filter((el) => el.offsetWidth > 0 || el.offsetHeight > 0);
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (e.shiftKey && (active === first || !panel.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuOpen]);

  /* ── holding the page still behind the open drawer ─────────────────────
     This was `document.body.style.overflow = 'hidden'`, which did not work
     and could not have: the scrolling element on this page is <html>, not
     <body>, so an overflow on body clips nothing and stops nothing. Measured
     on a 390px viewport with the drawer open, a 800px programmatic scroll
     moved the page the full 800px behind it. It was also actively harmful —
     `overflow` on body sets BOTH axes, which makes body a scroll container
     for every `position: sticky` descendant on the page, and main.scss uses
     `overflow-x: clip` precisely to avoid that.

     `lockScroll` is the project's own Lenis-aware lock (src/lib/scrollLock),
     and it is the lock that actually holds: it stops Lenis, cancels wheel,
     touchmove and the scroll keys, and sets `data-scroll-locked` on <html>
     for the `touch-action: none` rule in main.scss — which is what makes the
     lock hold on a phone without depending on the touchmove handler winning
     a race with the compositor.

     `toTop: false` is the whole reason that option exists. The lock was
     written for the opening overture, which parks at the top because it
     measures rects against a viewport that must not move; a drawer that
     scrolled the reader to the top of the document to open a menu would be a
     worse bug than the one being fixed here.

     An effect rather than a line in the toggle: the menu is also closed by
     Escape, by the overlay, by every nav link and by unmounting on a route
     change, and a lock released from each of those by hand is a lock that
     eventually leaks on one of them. */
  useEffect(() => {
    if (!menuOpen) return undefined;
    const release = lockScroll({ toTop: false });
    return release;
  }, [menuOpen]);

  /* Focus follows the drawer in. Without this the keyboard stays on the
     hamburger — which the open panel is now covering — so the first Tab lands
     somewhere the reader cannot see. The close control is the right landing
     point: it is the first thing in the panel and it is the way back out.
     `closeMenu` already does the other half, returning focus to the
     hamburger when the drawer shuts. */
  useEffect(() => {
    if (!menuOpen) return;
    const panel = document.getElementById('primary-nav');
    panel?.querySelector<HTMLElement>('.header__nav-close')?.focus();
  }, [menuOpen]);

  const closeMenu = () => {
    // `menuOpen` is read here rather than inside a `setMenuOpen` updater:
    // updaters must be pure, and React may invoke them twice in development,
    // which scheduled the focus hop twice. Only ever called from event
    // handlers, so the closed-over value is the current one.
    if (menuOpen) queueMicrotask(() => hamburgerRef.current?.focus());
    setMenuOpen(false);
  };

  const handleNavClick = (id: string, e: MouseEvent<HTMLAnchorElement>) => {
    closeMenu();
    // Off the home page this is a real navigation to /#id — let it happen.
    if (!onHome) return;

    e.preventDefault();
    const target = getSectionTop(id);
    if (target === null) return;

    isProgrammaticScrollRef.current = true;
    // the hash follows from this via the effect above, so it isn't written here
    setActiveSection(id);

    scrollToY(target);

    // A lazily loaded section can swap its placeholder for real content while
    // we are still travelling, which moves the target. Re-measure a couple of
    // times and correct if it drifted.
    correctionTimersRef.current.forEach(clearTimeout);
    correctionTimersRef.current = [400, 900].map((delay) =>
      setTimeout(() => {
        const next = getSectionTop(id);
        if (next === null) return;
        if (Math.abs(next - window.scrollY) > 8) scrollToY(next);
      }, delay)
    );

    if (scrollEndTimerRef.current) clearTimeout(scrollEndTimerRef.current);
    const releaseLock = () => {
      isProgrammaticScrollRef.current = false;
    };
    if ('onscrollend' in window) {
      window.addEventListener('scrollend', releaseLock, { once: true });
      scrollEndTimerRef.current = setTimeout(releaseLock, 1200);
    } else {
      scrollEndTimerRef.current = setTimeout(releaseLock, 900);
    }
  };

  const handleResumeDownload = async (e: MouseEvent<HTMLAnchorElement>) => {
    closeMenu();
    /* The download itself is shared with the Experience section's closing
       block — see src/lib/resume.ts for why it cannot just be the link. */
    await downloadResume(e);
  };

  const toggleMenu = () => {
    setMenuOpen((open) => !open);
  };

  return (
    <header
      ref={headerRef}
      data-tone={overDark ? 'dark' : undefined}
      className={`header${scrolled ? ' header--scrolled' : ''}`}
    >
      {/* A beat of the hero's entrance. The bar drops in from above once the
          headline is up, driven by the timeline in useHeroEntrance — which
          finds this element on `document`, because it is a sibling of <main>
          and outside the hero's own subtree. The from-state is keyed on
          `:root[data-hero-phase]` in entrance.scss and exists only while that
          attribute does, so this bar is visible by default on every other
          route. */}
      <div className="header__bar" data-hero="chrome">
        {/* Monogram plus wordmark. Both live inside one link and both are
            hidden from assistive tech, because the accessible name is spelled
            out on the anchor — without that a screen reader reads the mark and
            the name as "JB Jeyaseelan B". */}
        <Link
          href={hrefFor('home')}
          className="header__brand"
          aria-label={`${PERSON.name} — home`}
          onClick={(e) => handleNavClick('home', e)}
        >
          <span className="header__monogram" aria-hidden="true">
            {PERSON.initials}
          </span>
          <span className="header__brand-name" aria-hidden="true">
            {PERSON.name}
          </span>
        </Link>

        <nav
          id="primary-nav"
          aria-label="Primary"
          className={`header__nav${menuOpen ? ' header__nav--open' : ''}`}
          /* "This box owns its own scrolling." Two systems honour it and the
             drawer needs both: on a landscape phone its six links and two
             buttons need ~460px and the panel has 360, so it has to scroll —
             and by default neither of them would let it.

             Lenis reads this attribute natively and stops hijacking the wheel
             inside it; without that, a trackpad over the open drawer scrolled
             nothing at all, because Lenis cancels every wheel event on the
             page whether or not it is currently stopped. And `lockScroll`
             reads the same attribute as its exemption (see ALLOW_SELECTOR in
             src/lib/scrollLock.ts), so the lock held behind the drawer does
             not also cancel the drawer's own touchmove.

             `overscroll-behavior: contain` in Header.scss is the third part:
             it keeps a flick that reaches the end of the list from chaining
             out to the page behind it. */
          data-lenis-prevent
        >
          {/* The hamburger does turn into an X while the drawer is open, but
              the drawer stacks above the bar and covers it, so on a phone the
              open menu had no visible way out. This is that way out, drawn
              inside the panel and parked exactly where the toggle sits
              underneath it. Escape and the overlay still close the menu too. */}
          <button
            type="button"
            className="header__nav-close"
            onClick={closeMenu}
            aria-label="Close menu"
          >
            <FaTimes aria-hidden="true" />
          </button>

          {/* The rail exists so the indicator has a positioned box to be
              measured against and to travel inside. It is a wrapper rather
              than the <ul> itself because the indicator is a <span>, and a
              <span> is not a legal child of a list. */}
          <div className="header__nav-rail" ref={navRailRef}>
            {/* The sliding active marker. Hidden from assistive tech — the
                active link already carries `aria-current`, which is the real
                announcement; this is its visible half. */}
            <span
              className={`header__nav-indicator${indicator ? ' header__nav-indicator--on' : ''}`}
              aria-hidden="true"
              style={
                indicator
                  ? { transform: `translateX(${indicator.left}px)`, width: indicator.width }
                  : undefined
              }
            />

            {/* `role="list"` because `list-style: none` makes WebKit drop the
                list semantics entirely — VoiceOver would otherwise announce
                six loose links with no group boundary. */}
            <ul className="header__nav-list" role="list">
            {NAV_LINKS.map(({ label, id }) => (
              <li key={id}>
                <Link
                  href={hrefFor(id)}
                  className={`header__nav-link${activeSection === id ? ' header__nav-link--active' : ''}`}
                  /* `location`, not `page`: these are sections of the page the
                     visitor is already on, and "current page" is simply false. */
                  aria-current={activeSection === id ? 'location' : undefined}
                  onClick={(e) => handleNavClick(id, e)}
                >
                  {/* The label twice, in a box the height of one line. On
                      hover both copies travel up by exactly their own height:
                      the first leaves through the top, the second arrives
                      from the bottom, and the word appears to be replaced by
                      itself. The second copy is hidden from assistive tech —
                      it is the same word, and a screen reader announcing
                      "About About" is the cost of forgetting that. */}
                  <span className="header__nav-slide">
                    <span className="header__nav-text">{label}</span>
                    <span className="header__nav-text" aria-hidden="true">
                      {label}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
            </ul>
          </div>

          {/* Both bar buttons lean toward an approaching cursor. The wrapper
              is what moves; the anchor and the link inside keep their own
              boxes, their own focus rings and their own hit areas, so neither
              the download nor the keyboard path is touched. `data-cursor`
              hands each of them the cursor's arrow state. */}
          <div className="header__nav-actions">
            <MagneticButton strength={11} textStrength={4} radius={64}>
              <a
                href={RESUME_PATH}
                download={RESUME_FILENAME}
                className="btn btn--outline header__resume-btn"
                onClick={handleResumeDownload}
                title="Download resume (PDF)"
                data-cursor="button"
              >
                <span data-magnetic-text>
                  <FaDownload aria-hidden="true" />
                  <span className="header__resume-label">Resume</span>
                </span>
              </a>
            </MagneticButton>
            <MagneticButton strength={11} textStrength={4} radius={64}>
              <Link
                href={hrefFor('contact')}
                className="btn btn--primary header__talk-btn"
                onClick={(e) => handleNavClick('contact', e)}
                data-cursor="button"
              >
                <span data-magnetic-text>Let&apos;s Talk</span>
              </Link>
            </MagneticButton>
          </div>
        </nav>

        {/* The chip and the toggle travel as one group pinned to the right.
            Loose in a `space-between` bar they split the leftover room between
            them, which parked the chip mid-bar beside nothing at all. */}
        <div className="header__bar-controls">
          {/* The resume is the one thing on this bar a visitor may want without
              reading the site first, and on a phone it was the only action
              locked behind the toggle — two taps and a drawer for a download.
              Same anchor and same handler as the one inside the drawer, cut
              down to its icon so it fits the bar; the labelled copy stays in
              the menu for anyone who opens it. Hidden above 900px, where the
              full button
              is already in view. */}
          <a
            href={RESUME_PATH}
            download={RESUME_FILENAME}
            className="header__resume-chip"
            onClick={handleResumeDownload}
            aria-label="Download resume (PDF)"
            title="Download resume (PDF)"
          >
            <FaDownload aria-hidden="true" />
          </a>

          <button
            ref={hamburgerRef}
            className={`header__hamburger${menuOpen ? ' header__hamburger--open' : ''}`}
            onClick={toggleMenu}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="primary-nav"
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      {menuOpen && <div className="header__overlay" onClick={toggleMenu} aria-hidden="true" />}
    </header>
  );
};

export default Header;
