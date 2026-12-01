// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // ROOT LAYOUT & METADATA CONFIGURATION          ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

import './globals.css';
import FirebaseAnalytics from '@/components/firebase-analytics';

export const metadata = {
  title: 'DEMON AI — Nappier Intelligence Terminal',
  description: 'A dark, focused AI workspace for advanced research, coding, and analysis.',
  icons: {
    icon: '/lycifer-mark.svg',
    shortcut: '/lycifer-mark.svg',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#050505',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <FirebaseAnalytics />
        {children}
      </body>
    </html>
  );
}
