/* Author: Jeyaseelan B */
'use client';

import { useState, useEffect, useRef, type MouseEvent } from 'react';
import { FaDownload } from 'react-icons/fa';
import { scrollToY, getDocumentTop, getSectionTop, HEADER_OFFSET } from '../../lib/scroll';
import './Header.scss';

const RESUME_FILENAME = 'Jeyaseelan_B_Frontend_Developer.pdf';
const resumePdf = '/resume.pdf';

const navLinks = [
  { label: 'About', href: '#about' },
  { label: 'Skills', href: '#skills' },
  { label: 'Experience', href: '#experience' },
  { label: 'Projects', href: '#projects' },
  { label: 'Contact', href: '#contact' },
];

const Header = () => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const isProgrammaticScrollRef = useRef(false);
  const scrollEndTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const correctionTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const hamburgerRef = useRef<HTMLButtonElement>(null);
  const lastSyncedSectionRef = useRef<string | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);

      if (isProgrammaticScrollRef.current) return;

      const sections = ['home', 'about', 'skills', 'experience', 'projects', 'contact'];
      const scrollPos = window.scrollY + HEADER_OFFSET + 40;
      for (const id of sections) {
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

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  /* Keep the address bar in step with the section the reader is actually in.
     This has to be an effect, not part of the scroll handler: Next patches
     `window.history`, so `replaceState` updates the Router. Called from
     inside a `setActiveSection` updater it ran during Header's render, and
     React rejected it -- "Cannot update a component (Router) while rendering
     a different component (Header)". Running it after commit keeps render
     pure, and makes this the single place the hash is written. */
  useEffect(() => {
    // Adopt the arrival state rather than rewriting it on the first commit:
    // `activeSection` is still at its 'home' default then, so writing the hash
    // would strip a deep link (/#about -> /) before the scroll handler has
    // resolved where the visitor actually is. Tracking the last-synced value
    // rather than a has-run flag also makes this correct under StrictMode,
    // which mounts effects twice -- the second pass still sees 'home' and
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
  }, [activeSection]);

  useEffect(
    () => () => {
      if (scrollEndTimerRef.current) clearTimeout(scrollEndTimerRef.current);
      correctionTimersRef.current.forEach(clearTimeout);
    },
    []
  );

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuOpen]);

  const closeMenu = () => {
    // `menuOpen` is read here rather than inside a `setMenuOpen` updater:
    // updaters must be pure, and React may invoke them twice in development,
    // which scheduled the focus hop twice. Only ever called from event
    // handlers, so the closed-over value is the current one.
    if (menuOpen) queueMicrotask(() => hamburgerRef.current?.focus());
    setMenuOpen(false);
    // Clear the inline override rather than setting 'auto': 'auto' makes body
    // establish its own scroll container, which silently breaks every
    // `position: sticky` element on the page (e.g. the Projects coverflow).
    // This runs on every nav click, not just when the mobile menu was open.
    document.body.style.removeProperty('overflow');
  };

  const handleNavClick = (href: string, e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    closeMenu();
    const id = href.replace('#', '');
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

    // Force a real download instead of letting the browser open its PDF viewer,
    // which some browsers do even when the `download` attribute is present.
    if (typeof fetch !== 'function' || typeof URL.createObjectURL !== 'function') return;
    e.preventDefault();

    try {
      const res = await fetch(resumePdf);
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
      window.open(resumePdf, '_blank', 'noopener,noreferrer');
    }
  };

  const toggleMenu = () => {
    const next = !menuOpen;
    setMenuOpen(next);
    if (next) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.removeProperty('overflow');
    }
  };

  return (
    <header
      className={`header${scrolled ? ' header--scrolled' : ''}${menuOpen ? ' header--open' : ''}`}
    >
      <div className="header__bar">
        <a
          href="#home"
          className="header__brand"
          aria-label="Jeyaseelan B — home"
          onClick={(e) => handleNavClick('#home', e)}
        >
          <span className="header__brand-j">J</span>eyaseelan B
        </a>

        <nav id="primary-nav" className={`header__nav${menuOpen ? ' header__nav--open' : ''}`}>
          <ul className="header__nav-list">
            {navLinks.map(({ label, href }) => (
              <li key={label} className="header__nav-item">
                <a
                  href={href}
                  className={`header__nav-link${activeSection === href.replace('#', '') ? ' header__nav-link--active' : ''}`}
                  onClick={(e) => handleNavClick(href, e)}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>

          <div className="header__nav-actions">
            <a
              href={resumePdf}
              download={RESUME_FILENAME}
              className="header__resume-btn"
              onClick={handleResumeDownload}
              title="Download resume (PDF)"
            >
              <FaDownload aria-hidden="true" />
              <span>Resume</span>
            </a>
            <a
              href="#contact"
              className="header__talk-btn"
              onClick={(e) => handleNavClick('#contact', e)}
            >
              Let&apos;s Talk
            </a>
          </div>
        </nav>

        {/* The resume is the one thing on this bar a visitor may want
            without reading the site first, and on a phone it was the only
            action locked behind the toggle — two taps and a drawer for a
            download. This is the same anchor and the same handler as the
            one inside the drawer, cut down to its icon so it fits the bar;
            the labelled copy stays in the menu for anyone who opens it.
            Hidden above 900px, where the full button is already in view. */}
        <a
          href={resumePdf}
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
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          aria-controls="primary-nav"
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      {menuOpen && <div className="header__overlay" onClick={toggleMenu} />}
    </header>
  );
};

export default Header;
