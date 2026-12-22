'use client';

import { motion } from 'framer-motion';
import { scrollToSection } from '../../lib/scroll';
import { headerReveal } from '../../lib/scrollMotion';
import { SOCIAL_LINKS } from '../../lib/socials';
import './Footer.scss';

const Footer = () => {
  return (
    <motion.footer className="footer" {...headerReveal}>
      <div className="container footer__top">
        <div className="footer__brand-block">
          <a
            href="#home"
            className="footer__brand"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('home');
            }}
          >
            <span className="footer__brand-j">J</span>eyaseelan B
          </a>
          <p className="footer__tagline">
            Building clean, responsive web experiences with React &amp; Next.js.
          </p>
        </div>

        <div className="footer__socials">
          {SOCIAL_LINKS.map(({ Icon, href, label }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="footer__social"
              aria-label={label}
            >
              <Icon />
            </a>
          ))}
        </div>
      </div>

      <div className="footer__divider" />

      <div className="container footer__bottom">
        <p className="footer__copy">
          &copy; {new Date().getFullYear()} Jeyaseelan B. All rights reserved.
        </p>
        <p className="footer__credit">
          Designed &amp; Developed by <span className="footer__name">Jeyaseelan B</span>
        </p>
      </div>
    </motion.footer>
  );
};

export default Footer;
