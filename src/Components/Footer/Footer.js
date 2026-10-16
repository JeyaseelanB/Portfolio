import React from 'react';
import { FaGithub, FaLinkedin, FaWhatsapp } from 'react-icons/fa';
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
    <footer className="footer">
      <div className="footer__inner">
        <p className="footer__credit">
          Designed &amp; Developed by{' '}
          <span className="footer__name">Jeyaseelan B</span>
        </p>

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

        <p className="footer__copy">
          &copy; {new Date().getFullYear()} Jeyaseelan B. All rights reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
