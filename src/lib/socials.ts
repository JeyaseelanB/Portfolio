/**
 * The one list of social profiles the site links out to.
 *
 * These were hand-copied into the footer, the about section and now the hero.
 * Three copies of the same three URLs is three places to miss when one of
 * them changes — and one of them does need changing: the GitHub entry below
 * still points at github.com itself rather than a profile.
 */
import { FaGithub, FaLinkedin, FaWhatsapp } from 'react-icons/fa';
import type { IconType } from 'react-icons';

export type SocialLink = {
  Icon: IconType;
  href: string;
  /** used as the accessible name — the icons carry no text of their own. */
  label: string;
};

export const SOCIAL_LINKS: SocialLink[] = [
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
