import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'FakeBank Customer Service Portal',
  description: 'Customer service portal for FakeBank employees',
  icons: {
    icon: '/favicon.svg',
  },
  openGraph: {
    title: 'FakeBank Customer Service Portal',
    description: 'Internal portal for managing customer accounts and credit applications',
    images: ['/og-image.png'],
    type: 'website',
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element {
  return (
    <html lang="en" className="dark">
      <body className={inter.className}>
        <div className="min-h-screen bg-background text-foreground">
          {children}
        </div>
      </body>
    </html>
  );
}