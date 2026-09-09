import React, { useState, useEffect, useRef } from 'react';
import ThemeToggle from '../ThemeToggle/ThemeToggle';
import logoImg from '../../Images/Media (3).jpg';
import resumePdf from '../../File/Jeyaseelan_B_Frontend_Developer.pdf';
import './Header.scss';

const RESUME_FILENAME = 'Jeyaseelan_B_Frontend_Developer.pdf';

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
  const [logoShowsPic, setLogoShowsPic] = useState(false);
  const isProgrammaticScrollRef = useRef(false);
  const scrollEndTimerRef = useRef(null);

  useEffect(() => {
    const HEADER_OFFSET = 80;

    const handleScroll = () => {
      setScrolled(window.scrollY > 50);

      if (isProgrammaticScrollRef.current) return;

      const sections = ['home', 'about', 'skills', 'experience', 'projects', 'contact'];
      const scrollPos = window.scrollY + HEADER_OFFSET + 40;
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el) {
          const top = el.offsetTop;
          const bottom = top + el.offsetHeight;
          if (scrollPos >= top && scrollPos < bottom) {
            setActiveSection((prev) => {
              if (prev === id) return prev;
              const newHash = id === 'home' ? window.location.pathname : `#${id}`;
              window.history.replaceState(null, '', newHash);
              return id;
            });
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const closeMenu = () => {
    setMenuOpen(false);
    document.body.style.overflow = 'auto';
  };

  const handleNavClick = (href, e) => {
    e.preventDefault();
    closeMenu();
    const id = href.replace('#', '');
    const el = document.getElementById(id);
    if (!el) return;

    const HEADER_OFFSET = 80;
    const target = id === 'home' ? 0 : el.offsetTop - HEADER_OFFSET;

    isProgrammaticScrollRef.current = true;
    setActiveSection(id);
    if (id === 'home') {
      window.history.replaceState(null, '', window.location.pathname);
    } else {
      window.history.replaceState(null, '', `#${id}`);
    }

    window.scrollTo({ top: target, behavior: 'smooth' });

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

  const handleResumeDownload = async (e) => {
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
    document.body.style.overflow = next ? 'hidden' : 'auto';
  };

  return (
    <header className={`header${scrolled ? ' header--scrolled' : ''}${menuOpen ? ' header--open' : ''}`}>
      <div className="header__inner">
        <div className={`header__logo${logoShowsPic ? '' : ' header__logo--mono'}`}>
          <button
            type="button"
            className="header__logo-badge-btn"
            onClick={() => setLogoShowsPic((v) => !v)}
            aria-label={logoShowsPic ? 'Show JB monogram' : 'Show profile picture'}
            title={logoShowsPic ? 'Show JB' : 'Show picture'}
          >
            <span className="header__logo-badge">
              <span className="header__logo-track">
                <span className="header__logo-face header__logo-face--pic">
                  <img src={logoImg} alt="Jeyaseelan B" width="48" height="48" decoding="async" />
                </span>
                <span className="header__logo-face header__logo-face--mono">
                  <span className="header__logo-mono-letters">JB</span>
                </span>
              </span>
            </span>
          </button>
          <a
            href="#home"
            className="header__logo-word"
            onClick={(e) => handleNavClick('#home', e)}
          >
            Jeyaseelan<span className="header__logo-word-sep"> </span>B
          </a>
        </div>

        <nav className={`header__nav${menuOpen ? ' header__nav--open' : ''}`}>
          <ul className="header__nav-list">
            {navLinks.map(({ label, href }) => (
              <li key={label} className="header__nav-item">
                <a
                  href={href}
                  className={`header__nav-link${activeSection === href.replace('#', '') ? ' header__nav-link--active' : ''}`}
                  onClick={(e) => handleNavClick(href, e)}
                >
                  <span className="header__nav-num">{String(navLinks.findIndex(n => n.label === label) + 1).padStart(2, '0')}.</span>
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <a
            href={resumePdf}
            download={RESUME_FILENAME}
            className="header__resume-btn"
            onClick={handleResumeDownload}
            title="Download resume (PDF)"
          >
            Resume
          </a>
          <div className="header__theme-slot">
            <ThemeToggle />
          </div>
        </nav>

        <div className="header__theme-mobile">
          <ThemeToggle />
        </div>

        <button
          className={`header__hamburger${menuOpen ? ' header__hamburger--open' : ''}`}
          onClick={toggleMenu}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      {menuOpen && (
        <div className="header__overlay" onClick={toggleMenu} />
      )}
    </header>
  );
};

export default Header;
