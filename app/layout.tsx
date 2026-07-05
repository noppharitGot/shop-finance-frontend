import type { ReactNode } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import { Sarabun } from 'next/font/google';

import AuthGate from './components/auth-gate';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const sans = Sarabun({
  subsets: ['latin', 'thai'],
  variable: '--font-sans',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

export const metadata = {
  title: 'Shop Finance Manager',
  description: 'ระบบหน้าบ้านสำหรับจัดการการเงินร้านค้า',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="th">
      <body className={`${sans.variable} bg-body-tertiary`}>
        <AuthGate>{children}</AuthGate>
      </body>
    </html>
  );
}
