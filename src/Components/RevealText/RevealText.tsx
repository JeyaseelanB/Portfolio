'use client';

import { useMemo, type ElementType } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import './RevealText.scss';

type RevealTextProps = {
  as?: ElementType;
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
  duration?: number;
};

/**
 * Word-by-word mask reveal. Each word sits in an overflow-hidden box and
 * rises into place on a stagger, which is the heading treatment the
 * reference site uses for every section title.
 *
 * A newline in `text` forces a line break, so a heading can keep its intended
 * shape instead of wrapping wherever the container happens to end.
 */
const RevealText = ({
  as: Tag = 'span',
  text,
  className = '',
  delay = 0,
  stagger = 0.045,
  duration = 0.85,
}: RevealTextProps) => {
  const reduced = useReducedMotion();
  const raw = String(text);
  const label = useMemo(() => raw.replace(/\s*\n\s*/g, ' '), [raw]);
  const lines = useMemo(
    () => raw.split('\n').map((line) => line.trim().split(/\s+/).filter(Boolean)),
    [raw]
  );

  if (reduced) {
    return (
      <Tag className={`reveal-text reveal-text--static ${className}`} aria-label={label}>
        {lines.map((words, li) => (
          <span className="reveal-text__line" key={`line-${li}`}>
            {words.join(' ')}
          </span>
        ))}
      </Tag>
    );
  }

  const MotionTag = (motion[Tag as keyof typeof motion] ?? motion.span) as ElementType;

  return (
    <MotionTag
      className={`reveal-text ${className}`}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.4 }}
      variants={{
        hidden: {},
        visible: { transition: { delayChildren: delay, staggerChildren: stagger } },
      }}
      aria-label={label}
    >
      {lines.map((words, li) => (
        <span className="reveal-text__line" key={`line-${li}`}>
          {words.map((word, i) => (
            <span className="reveal-text__word" key={`${word}-${li}-${i}`} aria-hidden="true">
              <motion.span
                className="reveal-text__inner"
                variants={{
                  hidden: { y: '110%' },
                  visible: { y: '0%', transition: { duration, ease: [0.16, 1, 0.3, 1] } },
                }}
              >
                {word}
              </motion.span>
            </span>
          ))}
        </span>
      ))}
    </MotionTag>
  );
};

export default RevealText;
