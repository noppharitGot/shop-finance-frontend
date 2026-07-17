'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ReactElement, ReactNode } from 'react';

import { IconGear, IconLogout, IconList, IconOverview, IconReceipt, IconReports, IconUsers } from './icons';
import type { SessionUser } from './session';

type NavItem = {
  href: string;
  label: string;
  icon: (props: { size?: number }) => ReactElement;
};

const navGroups: Array<{ label: string; items: NavItem[] }> = [
  {
    label: 'งานหลัก',
    items: [
      { href: '/dashboard', label: 'ภาพรวม', icon: IconOverview },
      { href: '/transactions', label: 'รายการบัญชี', icon: IconList },
      { href: '/reports', label: 'รายงาน', icon: IconReports },
      { href: '/receipts', label: 'ใบเสร็จ', icon: IconReceipt },
    ],
  },
  {
    label: 'ทีมและระบบ',
    items: [
      { href: '/team', label: 'ผู้ใช้งาน', icon: IconUsers },
      { href: '/settings', label: 'ตั้งค่า', icon: IconGear },
    ],
  },
];

function initials(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return '?';
  return trimmed.slice(0, 2).toUpperCase();
}

type AppShellProps = {
  title: string;
  subtitle: string;
  user: SessionUser | null;
  onLogout: () => void;
  children: ReactNode;
};

export default function AppShell({ title, subtitle, user, onLogout, children }: AppShellProps) {
  const pathname = usePathname();

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">ร</div>
          <div className="brand-text">
            <div className="name">ระบบจัดการร้าน</div>
            <div className="sub">Finance Admin</div>
          </div>
        </div>

        <nav className="nav">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="nav-group-label">{group.label}</div>
              {group.items.map((item) => {
                const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link key={item.href} href={item.href} className={`nav-item ${active ? 'active' : ''}`}>
                    <Icon />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="profile-card">
            <div className="avatar">{initials(user?.username ?? '')}</div>
            <div>
              <div className="who">{user?.username || 'ไม่ทราบชื่อผู้ใช้'}</div>
              <div className="role">เจ้าของร้าน</div>
            </div>
          </div>
          <button type="button" className="logout-btn" onClick={onLogout}>
            <IconLogout />
            ออกจากระบบ
          </button>
        </div>
      </aside>

      <div className="main">
        <div className="topbar">
          <div className="titles">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          <div className="topbar-actions">
            <div className="avatar" style={{ width: 34, height: 34 }}>
              {initials(user?.username ?? '')}
            </div>
          </div>
        </div>

        <div className="content">{children}</div>
      </div>
    </div>
  );
}
