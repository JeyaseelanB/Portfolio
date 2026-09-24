import React, { useState, useEffect, useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import profileImg from '../../Images/image.png';
import './Hero.scss';

const roles = [
  'Frontend Developer',
  'React.js Developer',
  'Next.js Developer',
  'UI Engineer',
];

const Hero = () => {
  const [roleIndex, setRoleIndex] = useState(0);
  const [displayed, setDisplayed] = useState('');
  const [typing, setTyping] = useState(true);
  const sectionRef = useRef(null);

  // hero image drifts slower than the page, like the reference's parallax bg
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const imageY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', '-40%']);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);

  useEffect(() => {
    const current = roles[roleIndex];

    if (typing) {
      if (displayed.length < current.length) {
        const t = setTimeout(() => {
          setDisplayed(current.slice(0, displayed.length + 1));
        }, 70);
        return () => clearTimeout(t);
      } else {
        const t = setTimeout(() => setTyping(false), 1800);
        return () => clearTimeout(t);
      }
    } else {
      if (displayed.length > 0) {
        const t = setTimeout(() => {
          setDisplayed(displayed.slice(0, -1));
        }, 40);
        return () => clearTimeout(t);
      } else {
        setRoleIndex((i) => (i + 1) % roles.length);
        setTyping(true);
      }
    }
  }, [displayed, typing, roleIndex]);

  return (
    <section id="home" className="hero" data-theme-section="dark" ref={sectionRef}>
      <motion.div className="hero__bg" style={{ y: imageY }} aria-hidden="true">
        <img
          src={profileImg}
          alt=""
          className="hero__bg-img"
          decoding="async"
          fetchpriority="high"
        />
        <span className="hero__scrim" />
      </motion.div>

      <motion.div
        className="hero__content-wrap"
        style={{ y: contentY, opacity: contentOpacity }}
      >
        <motion.div
          className="hero__partner-wrap"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="hero__dot" aria-hidden="true" />
          <span className="hero__label">Available for work</span>
          <span className="hero__dot hero__dot--static" aria-hidden="true" />
          <span className="hero__label hero__label--typed">
            {displayed}
            <span className="hero__cursor" aria-hidden="true" />
          </span>
        </motion.div>

        <motion.div
          className="hero__locate-wrap"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="hero__label hero__label--right">
            Open to relocate
            <span className="hero__block-span">anywhere.</span>
          </p>
        </motion.div>
      </motion.div>

      <motion.span
        className="hero__scroll-hint"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        aria-hidden="true"
      >
        Scroll
      </motion.span>
    </section>
  );
};

export default Hero;
