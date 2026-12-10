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

export const metadata = {
  title: 'Οδηγός Prompts για Δημοσιογράφους',
  description:
    'Έτοιμα δημοσιογραφικά prompts για γρήγορες, αξιόπιστες και επαγγελματικές δημοσιεύσεις.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function PromptEngineeringLayout({ children }) {
  return (
    <div className={`${literata.variable} ${ibmPlexSans.variable}`}>
      {children}
    </div>
  );
}
