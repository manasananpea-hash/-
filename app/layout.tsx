import type {Metadata} from 'next';
import './globals.css'; // Global styles
import { Sarabun } from 'next/font/google';

const sarabun = Sarabun({
  subsets: ['thai', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sarabun',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Rental Invoice Manager',
  description: 'Manage rental invoices and meters',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={sarabun.variable}>
      <body suppressHydrationWarning className="font-sans">{children}</body>
    </html>
  );
}
