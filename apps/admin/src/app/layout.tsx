import type { Metadata } from 'next';
import { Nunito, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const nunito = Nunito({
  subsets: ['latin', 'vietnamese'],
  weight: ['600', '700', '800'],
  variable: '--font-nunito',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
});

export const metadata: Metadata = {
  title: '🐾 Pawfect Care Portal — Quản Trị Trung Tâm Thú Cưng',
  description:
    'Hệ thống quản trị Lễ tân, Phòng Spa, Phòng khám Thú y & Pet Shop phong cách Pawfect Pastel.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${nunito.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-cream text-cocoa antialiased">{children}</body>
    </html>
  );
}
