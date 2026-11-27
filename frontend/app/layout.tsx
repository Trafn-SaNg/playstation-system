import type { Metadata } from 'next';
import './globals.css';
import { ChatWidget } from '@/components/chat-widget';
import { MotionRuntime } from '@/components/motion-runtime';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: 'PlayStation System | PlayStation chính hãng',
  description: 'Cửa hàng PlayStation với quản lý tồn kho và bảo hành theo serial.',
  openGraph: {
    title: 'PlayStation System | PlayStation chính hãng',
    description: 'Cửa hàng PlayStation với quản lý tồn kho và bảo hành theo serial.',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'PlayStation System' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PlayStation System | PlayStation chính hãng',
    description: 'PlayStation chính hãng, tồn kho minh bạch.',
    images: ['/og.png'],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>
        <MotionRuntime />
        <div className="site-page-enter">{children}</div>
        <ChatWidget />
      </body>
    </html>
  );
}
