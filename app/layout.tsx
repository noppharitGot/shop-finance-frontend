import type { ReactNode } from 'react';
import './globals.css';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata = {
  title: 'Shop Finance Admin',
  description: 'แผงควบคุมสำหรับดูแลบัญชีร้านค้า',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
