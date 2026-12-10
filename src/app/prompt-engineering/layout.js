import { Literata, IBM_Plex_Sans } from 'next/font/google';
import './prompt-engineering.css';

const literata = Literata({
  subsets: ['greek', 'latin'],
  weight: ['500', '600', '700'],
  variable: '--font-pe-serif',
  display: 'swap',
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['greek', 'latin'],
  weight: ['400', '500', '600'],
  variable: '--font-pe-sans',
  display: 'swap',
});

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F7F4EE' },
    { media: '(prefers-color-scheme: dark)', color: '#131210' },
  ],
};

export const metadata = {
  title: 'Οδηγός Prompts για Δημοσιογράφους',
  description:
    'Έτοιμα δημοσιογραφικά prompts για γρήγορες, αξιόπιστες και επαγγελματικές δημοσιεύσεις.',
  manifest: '/prompt-engineering/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'Prompts',
    statusBarStyle: 'default',
  },
  icons: {
    icon: [
      { url: '/prompt-engineering/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/prompt-engineering/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/prompt-engineering/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  robots: {
    index: false,
    follow: false,
  },
  other: {
    'apple-mobile-web-app-capable': 'yes',
  },
};

export default function PromptEngineeringLayout({ children }) {
  return (
    <div className={`${literata.variable} ${ibmPlexSans.variable}`}>
      {children}
    </div>
  );
}
