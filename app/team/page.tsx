'use client';

import { useEffect, useState } from 'react';

import AppShell from '../components/app-shell';
import AuthRequired from '../components/auth-required';
import StatusChip from '../components/status-chip';
import { clearStoredSessionAndRedirectToLogin, readStoredToken, readStoredUser, SessionUser } from '../components/session';

export default function TeamPage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    const nextToken = readStoredToken();
    setUser(readStoredUser());
    setToken(nextToken);
    if (!nextToken) setToken('');
  }, []);

  function handleLogout() {
    clearStoredSessionAndRedirectToLogin('/team');
  }

  if (token === null) return null;
  if (!token) return <AuthRequired />;

  return (
    <AppShell title="ผู้ใช้งาน" subtitle="จัดการสิทธิ์การเข้าถึงของทีมงาน" user={user} onLogout={handleLogout}>
      <div className="card">
        <div className="card-head">
          <div>
            <h3>บัญชีที่เข้าถึงระบบนี้ได้</h3>
            <p>ยืนยันตัวตนด้วยบัญชีร้านเดียว (username/password ต่อ backend หนึ่งตัว)</p>
          </div>
        </div>
        <table>
          <thead><tr><th>ชื่อผู้ใช้</th><th>บทบาท</th><th>สถานะ</th></tr></thead>
          <tbody>
            <tr>
              <td><strong>{user?.username ?? '-'}</strong></td>
              <td>Owner</td>
              <td><StatusChip tone="good" label="ใช้งานอยู่ตอนนี้" /></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h3>เชิญผู้ใช้งานเพิ่ม</h3>
            <p>ยังไม่รองรับในเวอร์ชันนี้</p>
          </div>
        </div>
        <div className="empty-state" style={{ textAlign: 'left', padding: '10px 4px' }}>
          backend ตอนนี้รองรับผู้ใช้หลายคนได้ผ่าน <code>/auth/register</code> (สร้างบัญชีแยก) แต่ยังไม่มีระบบกำหนดบทบาท/สิทธิ์
          หรือรายชื่อผู้ใช้งานทั้งหมดในบัญชีเดียวกัน หน้านี้เตรียมโครงไว้ล่วงหน้า — เมื่อ backend เพิ่ม API จัดการทีม
          ค่อยต่อการเชิญ/ลบสิทธิ์จริงเข้ามาแทนที่ตรงนี้ได้ทันที
        </div>
      </div>
    </AppShell>
  );
}
