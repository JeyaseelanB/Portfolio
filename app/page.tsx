'use client';

import dynamic from 'next/dynamic';

/**
 * The whole interactive shell is client-only. Every layer below it (Lenis
 * momentum scroll, the canvas ember fields, the scroll-linked reveals) needs
 * real layout and a live pointer, and two of them seed themselves from
 * Math.random()/the clock — server-rendering any of that would only produce
 * markup the client immediately replaces, with a hydration mismatch on the
 * way through.
 */
const App = dynamic(() => import('../src/Components/App'), { ssr: false });

export default function Page() {
  return <App />;
}
