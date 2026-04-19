import { Noto_Sans_Devanagari, Space_Grotesk } from 'next/font/google';
import './globals.css';
import AppShell from '../components/AppShell';
import Providers from '../components/Providers';

const displayFont = Space_Grotesk({ subsets: ['latin'], variable: '--font-display' });
const bodyFont = Noto_Sans_Devanagari({ subsets: ['latin', 'devanagari'], variable: '--font-body' });

export const metadata = {
  title: 'JanSahayak AI',
  description: 'Access government benefits with Google-only authentication and deterministic AI matching.',
  manifest: '/manifest.webmanifest',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${displayFont.variable} ${bodyFont.variable}`}>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}