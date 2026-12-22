import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '../src/styles/main.scss';

export const metadata: Metadata = {
  title: 'Jeyaseelan B | Software Engineer & Frontend Developer',
  description:
    'Jeyaseelan B - Software Engineer & Frontend Developer. Building stunning web experiences with React, Next.js, and modern web technologies.',
  keywords: [
    'Jeyaseelan B',
    'Frontend Developer',
    'React Developer',
    'Next.js',
    'Software Engineer',
    'Portfolio',
  ],
  authors: [{ name: 'Jeyaseelan B' }],
  manifest: '/manifest.json',
  icons: {
    icon: { url: '/logo-dark.svg', type: 'image/svg+xml' },
    apple: '/logo-dark.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#07070a',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800&family=Inter:wght@600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <noscript>You need to enable JavaScript to run this app.</noscript>
        {children}
      </body>
    </html>
  );
}
