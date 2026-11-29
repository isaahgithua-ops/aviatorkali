
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://spotybet.me'),
  title: 'Spotybet Aviator',
  description: 'Spotybet Aviator - Official Crash Game',
  openGraph: {
    title: 'Spotybet Aviator',
    description: 'Spotybet Aviator - Official Crash Game',
    url: 'https://spotybet.me',
    siteName: 'Spotybet Aviator',
    images: [
      {
        url: '/logo.jpg?v=20260701',
        width: 512,
        height: 512,
        alt: 'Spotybet Aviator',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Spotybet Aviator',
    description: 'Spotybet Aviator - Official Crash Game',
    images: ['/logo.jpg?v=20260701'],
  },
  icons: {
    icon: '/favicon.png?v=20260701',
    shortcut: '/favicon.png?v=20260701',
    apple: '/logo.jpg?v=20260701',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.png?v=20260701" />
        <link rel="shortcut icon" href="/favicon.png?v=20260701" />
        <link rel="apple-touch-icon" href="/logo.jpg?v=20260701" />
      </head>
      <body>{children}</body>
    </html>
  );
}
