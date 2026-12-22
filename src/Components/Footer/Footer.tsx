'use client';

import { motion } from 'framer-motion';
import { FaGithub, FaLinkedin, FaWhatsapp } from 'react-icons/fa';
import { scrollToSection } from '../../lib/scroll';
import { headerReveal } from '../../lib/scrollMotion';
import './Footer.scss';

const socials = [
  {
    Icon: FaGithub,
    href: 'https://github.com/',
    label: 'GitHub',
  },
  {
    Icon: FaLinkedin,
    href: 'https://www.linkedin.com/in/jeyaseelan-b-jm112002',
    label: 'LinkedIn',
  },
  {
    Icon: FaWhatsapp,
    href: 'https://wa.me/916382100596',
    label: 'WhatsApp',
  },
];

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
          {socials.map(({ Icon, href, label }) => (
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
