/* Author: Jeyaseelan B */
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Fragment_Mono, Instrument_Serif, Inter_Tight, Space_Grotesk } from 'next/font/google';
import { PERSON, SITE_URL } from '../src/data/portfolio';
import '../src/styles/main.scss';

/* ── type ────────────────────────────────────────────────────────────────
   The reference's three working faces. Inter Tight carries both headlines and
   body at weight 500; Fragment Mono appears only as uppercase eyebrow chips;
   Instrument Serif Italic stands in for the licensed Season Mix as the accent
   word inside a headline — the reference's own fallback stack names Instrument
   Serif, so the substitution is theirs rather than a guess.

   These were three <link> tags to fonts.googleapis.com. next/font downloads
   the files at build time and serves them from this origin instead, which
   removes a render-blocking request to a third party, removes the DNS and TLS
   handshake that came with it, and — because each face is declared with a
   `fallback` and `adjustFontFallback` — removes the reflow that used to happen
   when the real face replaced the fallback. Nothing about the typography
   changes; only where the bytes come from. */
const interTight = Inter_Tight({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter-tight',
  display: 'swap',
  fallback: ['Inter', 'Helvetica Neue', 'Arial', 'sans-serif'],
});

const fragmentMono = Fragment_Mono({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-fragment-mono',
  display: 'swap',
  fallback: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
});

/* Both styles: the roman is never used on its own, but the italic is the
   accent word inside every section heading, and asking for italic alone makes
   the browser synthesise the roman if anything ever falls back to it. */
const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument-serif',
  display: 'swap',
  fallback: ['Georgia', 'Times New Roman', 'serif'],
});

/* The display face, and the only thing on the site set in it: the hero name.
   It is a geometric grotesque with wide, open uppercase letterforms — which
   is what the editorial composition needs, because the name has to hold a
   whole screen on its own before anything else arrives. Inter Tight is a text
   face; at 150px its tight apertures read as cramped rather than as display
   type, which is why this is a second family rather than a bigger size of the
   first. Weights 500 and 700 only: 700 for the name, 500 for the nav. */
const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-display-face',
  display: 'swap',
  fallback: ['Inter Tight', 'Helvetica Neue', 'Arial', 'sans-serif'],
});

const TITLE = `${PERSON.name} | ${PERSON.title} & Frontend Developer`;
const DESCRIPTION = PERSON.intro;

export const metadata: Metadata = {
  /* Required for the Open Graph and canonical URLs below to resolve to
     absolute addresses — relative ones are ignored by every crawler that
     reads them. */
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITLE,
    /* Case studies set only their own title; this frames it. */
    template: `%s | ${PERSON.name}`,
  },
  description: DESCRIPTION,
  applicationName: `${PERSON.name} — Portfolio`,
  keywords: [
    PERSON.name,
    'Frontend Developer',
    'React Developer',
    'Next.js Developer',
    'TypeScript',
    'Software Engineer',
    'Portfolio',
    'Chennai',
  ],
  authors: [{ name: PERSON.name }],
  creator: PERSON.name,
  alternates: { canonical: '/' },
  manifest: '/manifest.json',
  /* The SVG first so anything that understands one gets the vector; the ICO
     after it as the universal fallback, and it now carries six real renders
     (16 through 256) rather than a single downsample. Both are the same JB
     outlines — see scripts/make-icons.py.

     All three files previously pointed at Create React App's leftovers: the
     React atom was still sitting in public/ as favicon.ico, logo192.png and
     logo512.png, and since browsers prefer the .ico, that is the mark that
     was actually showing in the tab. */
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: '16x16 32x32 48x48 64x64 128x128 256x256' },
    ],
    apple: { url: '/apple-icon.png', sizes: '180x180' },
  },
  openGraph: {
    type: 'website',
    siteName: `${PERSON.name} — Portfolio`,
    title: TITLE,
    description: DESCRIPTION,
    url: '/',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
  },
};

export const viewport: Viewport = {
  /* The colour the browser paints its own chrome with on a phone. It follows
     the TOP of the page, not its average: the hero is a dark set-piece now,
     so a paper-coloured address bar sits above a near-black screen with a
     hard seam between them. */
  themeColor: '#08090d',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    /* The three font variables are declared on <html> so the token layer in
       main.scss can resolve --font-sans/--font-mono/--font-season from them;
       putting them on <body> would leave anything that styles <html> itself
       (the page background, the scrollbar) without them. */
    <html
      lang="en"
      className={`${interTight.variable} ${fragmentMono.variable} ${instrumentSerif.variable} ${spaceGrotesk.variable}`}
    >
      <body>
        <noscript>You need to enable JavaScript to run this app.</noscript>
        {children}
      </body>
    </html>
  );
}
