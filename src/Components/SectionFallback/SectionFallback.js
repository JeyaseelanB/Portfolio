import React from 'react';
import './SectionFallback.scss';

/**
 * Height placeholder for a lazily loaded section. Without it the page grows
 * as each chunk lands, which yanks the scroll position and makes sections
 * pop in instead of animating in.
 */
const SectionFallback = () => <div className="section-fallback" aria-hidden="true" />;

export default SectionFallback;
