'use client';

import { useEffect, useState } from 'react';
import { FaArrowUp } from 'react-icons/fa';
import { scrollToY } from '../../lib/scroll';
import './ScrollToTop.scss';

const ScrollToTop = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const toTop = () => {
    scrollToY(0);
    /* Clearing the hash is the point — the reader is at the top, so `#contact`
       in the address bar is simply false. The search string has to survive it
       though: this was `window.location.pathname` alone, which also threw away
       any query on the URL, so arriving from a campaign link and pressing
       back-to-top silently dropped the `?utm_...` the visit was attributed by.
       Header.tsx already spells it this way where it writes the hash. */
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}`
    );
  };

  return (
    <button
      type="button"
      className={`scroll-top${visible ? ' scroll-top--visible' : ''}`}
      onClick={toTop}
      aria-label="Scroll to top"
    >
      <FaArrowUp />
    </button>
  );
};

export default ScrollToTop;
