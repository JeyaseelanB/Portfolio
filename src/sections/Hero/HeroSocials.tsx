/* Author: Jeyaseelan B */
'use client';

import { motion } from 'framer-motion';
import { SOCIAL_LINKS } from '../../lib/socials';
import { EASE_BACK_OUT } from '../../lib/scrollMotion';

/* No `initial`/`animate` of its own: this row is a child of the copy
   column's stagger container, so it inherits hidden/visible from there and
   the icons fall in after the CTAs rather than on their own clock. */
const row = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const badge = {
  hidden: { opacity: 0, y: 16, scale: 0.8 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, ease: EASE_BACK_OUT },
  },
};

/**
 * The hero's outbound links: GitHub, LinkedIn, WhatsApp as dark glass discs
 * under the CTAs, cut from the same metal as the pills above them.
 *
 * The hover lift is a framer `whileHover` rather than a CSS `:hover`
 * transform, and that is not a style preference — framer owns the inline
 * `transform` on these anchors for the entry animation, and an inline
 * transform beats a stylesheet one, so a CSS lift would simply never fire
 * once the icons had landed. Everything hover touches that framer does not
 * own (border, bloom, the crimson fill) stays in Hero.scss.
 */
const HeroSocials = () => (
  <motion.div className="hero__socials" variants={row}>
    {SOCIAL_LINKS.map(({ Icon, href, label }) => (
      <motion.a
        key={label}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="hero__social"
        aria-label={label}
        variants={badge}
        whileHover={{ y: -3 }}
        whileTap={{ scale: 0.94 }}
      >
        <Icon aria-hidden="true" />
      </motion.a>
    ))}
  </motion.div>
);

export default HeroSocials;
