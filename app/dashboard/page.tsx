'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import AppShell from '../components/app-shell';
import AuthRequired from '../components/auth-required';
import BarList from '../components/bar-list';
import { formatTHB, formatDateTime } from '../components/format';
import StatusChip, { StatusTone } from '../components/status-chip';
import TrendChart from '../components/trend-chart';
import { clearStoredSessionAndRedirectToLogin, readStoredToken, readStoredUser, SessionUser } from '../components/session';

type CategoryTotal = { category: string; type: 'income' | 'expense'; amount: number };
type MonthlyPoint = { month: string; income: number; expense: number };

type Transaction = {
  id: number;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  occurred_at: string;
  description: string;
};

type LineReceipt = {
  id: number;
  receipt_title: string;
  vendor_name: string;
  processing_status: string;
  created_at: string;
};

type DashboardResponse = {
  user: SessionUser;
  summary: {
    total_income: number;
    total_expense: number;
    net_cashflow: number;
    transaction_count: number;
    category_totals: CategoryTotal[];
    monthly_trend: MonthlyPoint[];
  };
  recent_transactions: Transaction[];
  line_receipts: LineReceipt[];
  error?: string;
};

function receiptStatusTone(status: string): StatusTone {
  if (status === 'processed') return 'good';
  if (status === 'failed') return 'critical';
  return 'warning';
}

function receiptStatusLabel(status: string) {
  if (status === 'processed') return 'ตรวจแล้ว';
  if (status === 'failed') return 'อ่านไม่สำเร็จ';
  if (status === 'processing') return 'กำลังประมวลผล';
  return 'รอตรวจสอบ';
}

export default function DashboardPage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [message, setMessage] = useState('กำลังโหลดภาพรวม...');

  useEffect(() => {
    const nextToken = readStoredToken();
    setUser(readStoredUser());
    setToken(nextToken);
    if (!nextToken) {
      setToken('');
      setMessage('ยังไม่พบ session login ในเบราว์เซอร์นี้');
      return;
    }

    void (async () => {
      try {
        const response = await fetch('/api/dashboard', {
          headers: { Authorization: `Bearer ${nextToken}` },
          cache: 'no-store',
        });
        const data = (await response.json()) as DashboardResponse;
        if (!response.ok) {
          if (response.status === 401) {
            clearStoredSessionAndRedirectToLogin('/dashboard');
            return;
          }
          throw new Error(data.error || `HTTP ${response.status}`);
        }
        setDashboard(data);
        setMessage('');
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'โหลด dashboard ไม่สำเร็จ');
      }
    })();
  }, []);

  function handleLogout() {
    clearStoredSessionAndRedirectToLogin('/dashboard');
  }

  if (token === null) return null;
  if (!token) return <AuthRequired />;

  const summary = dashboard?.summary;
  const receipts = dashboard?.line_receipts ?? [];
  const recentTransactions = dashboard?.recent_transactions ?? [];
  const trendData = (summary?.monthly_trend ?? []).map((point) => ({ label: point.month, income: point.income, expense: point.expense }));
  const topExpenseCategories = (summary?.category_totals ?? [])
    .filter((item) => item.type === 'expense')
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 4)
    .map((item) => ({ label: item.category, value: item.amount }));

  return (
    <AppShell title="ภาพรวม" subtitle="สรุปกระแสเงินสด คิวใบเสร็จ และรายการล่าสุดของร้าน" user={user} onLogout={handleLogout}>
      {message ? <div className="alert alert-info">{message}</div> : null}

      <section className="grid cols-4">
        <div className="card">
          <p className="eyebrow">กระแสเงินสดสุทธิ</p>
          <p className="stat-value">{formatTHB(summary?.net_cashflow ?? 0)}</p>
        </div>
        <div className="card">
          <p className="eyebrow">รายรับ</p>
          <p className="stat-value">{formatTHB(summary?.total_income ?? 0)}</p>
        </div>
        <div className="card">
          <p className="eyebrow">รายจ่าย</p>
          <p className="stat-value">{formatTHB(summary?.total_expense ?? 0)}</p>
        </div>
        <div className="card">
          <p className="eyebrow">จำนวนรายการ</p>
          <p className="stat-value">{summary?.transaction_count ?? 0}</p>
        </div>
      </section>

      <section className="grid cols-12">
        <div className="card" style={{ gridColumn: 'span 8' }}>
          <div className="card-head">
            <div>
              <h3>แนวโน้มรายรับ–รายจ่าย</h3>
              <p>ย้อนหลัง 6 เดือน</p>
            </div>
            <div className="legend">
              <span className="lg"><span className="sw" style={{ background: 'var(--income)' }} />รายรับ</span>
              <span className="lg"><span className="sw" style={{ background: 'var(--expense)' }} />รายจ่าย</span>
            </div>
          </div>
          <TrendChart data={trendData} />
        </div>

        <div className="card" style={{ gridColumn: 'span 4' }}>
          <div className="card-head">
            <div><h3>รายจ่ายตามหมวด</h3><p>สูงสุด 4 หมวด</p></div>
          </div>
          <BarList items={topExpenseCategories} />
        </div>
      </section>

      <section className="grid cols-12">
        <div className="card" style={{ gridColumn: 'span 7' }}>
          <div className="card-head">
            <div><h3>คิวใบเสร็จ</h3><p>รอตรวจสอบก่อนบันทึกเข้าบัญชี</p></div>
            <Link className="btn btn-ghost" href="/receipts">ดูทั้งหมด</Link>
          </div>
          {!receipts.length ? (
            <div className="empty-state">ยังไม่มีใบเสร็จใหม่</div>
          ) : (
            <table>
              <thead><tr><th>ร้านค้า</th><th>สถานะ</th><th className="num">เวลา</th></tr></thead>
              <tbody>
                {receipts.slice(0, 5).map((receipt) => (
                  <tr key={receipt.id}>
                    <td>{receipt.receipt_title || receipt.vendor_name || `ใบเสร็จ #${receipt.id}`}</td>
                    <td><StatusChip tone={receiptStatusTone(receipt.processing_status)} label={receiptStatusLabel(receipt.processing_status)} /></td>
                    <td className="num" style={{ color: 'var(--ink-muted)' }}>{formatDateTime(receipt.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card" style={{ gridColumn: 'span 5' }}>
          <div className="card-head">
            <div><h3>รายการล่าสุด</h3><p>บันทึกโดยทีมงาน</p></div>
            <Link className="btn btn-ghost" href="/transactions">ดูทั้งหมด</Link>
          </div>
          {!recentTransactions.length ? (
            <div className="empty-state">ยังไม่มีรายการบัญชี</div>
          ) : (
            <table>
              <tbody>
                {recentTransactions.slice(0, 5).map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div style={{ fontSize: 12.5 }}>{item.description || item.category}</div>
                      <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{item.category}</div>
                    </td>
                    <td className="num" style={{ color: item.type === 'income' ? 'var(--income)' : 'var(--expense)' }}>
                      {item.type === 'income' ? '+' : '-'}{formatTHB(item.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </AppShell>
  );
}
