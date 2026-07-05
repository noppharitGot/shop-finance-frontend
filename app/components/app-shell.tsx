'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ReactNode } from 'react';

import type { SessionUser } from './session';

type AppShellProps = {
  title: string;
  subtitle: string;
  user: SessionUser | null;
  onLogout: () => void;
  children: ReactNode;
};

const navItems = [
  { href: '/dashboard', label: 'ภาพรวม' },
  { href: '/transactions', label: 'รายการบัญชี' },
  { href: '/reports', label: 'รายงาน' },
  { href: '/receipts', label: 'ใบเสร็จ' },
  { href: '/settings', label: 'ตั้งค่า LINE' },
];

export default function AppShell({ title, subtitle, user, onLogout, children }: AppShellProps) {
  const pathname = usePathname();

  return (
    <div className="container-fluid">
      <div className="row min-vh-100">
        <aside className="col-12 col-lg-3 col-xl-2 bg-dark text-white p-0 border-end border-dark-subtle">
          <div className="d-flex flex-column h-100 p-3 p-xl-4">
            <div className="mb-4">
              <p className="text-uppercase small text-white-50 mb-2">Shop Finance Manager</p>
              <h1 className="h4 mb-1">ศูนย์ควบคุม</h1>
              <p className="small text-white-50 mb-0">แยกงานเป็นหน้า ใช้ง่ายกว่าเดิม</p>
            </div>

            <nav className="nav nav-pills flex-column gap-2 mb-4">
              {navItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`nav-link d-flex align-items-center rounded-3 px-3 py-2 ${active ? 'active' : 'text-white'}`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-auto rounded-4 border border-secondary-subtle bg-black bg-opacity-25 p-3">
              <p className="small text-white-50 mb-1">ผู้ใช้งานปัจจุบัน</p>
              <strong className="d-block mb-3">{user?.username || 'ไม่ทราบชื่อผู้ใช้'}</strong>
              <button type="button" className="btn btn-outline-light btn-sm w-100" onClick={onLogout}>
                ออกจากระบบ
              </button>
            </div>
          </div>
        </aside>

        <main className="col-12 col-lg-9 col-xl-10 px-3 px-md-4 py-4">
          <header className="mb-4 rounded-4 border bg-white p-4 shadow-sm">
            <p className="text-uppercase small text-body-tertiary mb-2">พื้นที่ทำงาน</p>
            <div className="d-flex flex-column gap-2 flex-xl-row align-items-xl-end justify-content-xl-between">
              <div>
                <h2 className="h3 mb-1">{title}</h2>
                <p className="text-body-secondary mb-0">{subtitle}</p>
              </div>
              <div className="small text-body-tertiary">เลย์เอาต์เมนูด้านข้าง แยกตามหน้าใช้งาน</div>
            </div>
          </header>

          {children}
        </main>
      </div>
    </div>
  );
}
