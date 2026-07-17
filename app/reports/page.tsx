'use client';

import { useEffect, useState } from 'react';

import AppShell from '../components/app-shell';
import AuthRequired from '../components/auth-required';
import BarList from '../components/bar-list';
import TrendChart from '../components/trend-chart';
import { clearStoredSessionAndRedirectToLogin, readStoredToken, readStoredUser, SessionUser } from '../components/session';

type CategoryTotal = { category: string; type: 'income' | 'expense'; amount: number };
type MonthlyPoint = { month: string; income: number; expense: number };

type SummaryResponse = {
  total_income: number;
  total_expense: number;
  net_cashflow: number;
  transaction_count: number;
  category_totals: CategoryTotal[];
  monthly_trend: MonthlyPoint[];
  error?: string;
};

const channelColors = ['var(--chan-1)', 'var(--chan-2)', 'var(--chan-3)', 'var(--accent)'];

export default function ReportsPage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [message, setMessage] = useState('กำลังโหลดรายงาน...');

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
        const response = await fetch('/api/reports/summary', {
          headers: { Authorization: `Bearer ${nextToken}` },
          cache: 'no-store',
        });
        const data = (await response.json()) as SummaryResponse;
        if (!response.ok) {
          if (response.status === 401) {
            clearStoredSessionAndRedirectToLogin('/reports');
            return;
          }
          throw new Error(data.error || `HTTP ${response.status}`);
        }
        setSummary(data);
        setMessage('');
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'โหลดรายงานไม่สำเร็จ');
      }
    })();
  }, []);

  function handleLogout() {
    clearStoredSessionAndRedirectToLogin('/reports');
  }

  if (token === null) return null;
  if (!token) return <AuthRequired />;

  const trendData = (summary?.monthly_trend ?? []).map((point) => ({ label: point.month, income: point.income, expense: point.expense }));
  const expenseCategories = (summary?.category_totals ?? [])
    .filter((item) => item.type === 'expense')
    .sort((a, b) => b.amount - a.amount)
    .map((item) => ({ label: item.category, value: item.amount }));
  const incomeCategories = (summary?.category_totals ?? [])
    .filter((item) => item.type === 'income')
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 4)
    .map((item, index) => ({ label: item.category, value: item.amount, color: channelColors[index % channelColors.length] }));

  return (
    <AppShell title="รายงาน" subtitle="แนวโน้มรายเดือน สัดส่วนหมวดหมู่ และช่องทางรายรับ" user={user} onLogout={handleLogout}>
      {message ? <div className="alert alert-info">{message}</div> : null}

      <section className="grid cols-12">
        <div className="card" style={{ gridColumn: 'span 8' }}>
          <div className="card-head">
            <div>
              <h3>แนวโน้มรายเดือน</h3>
              <p>เปรียบเทียบรายรับ–รายจ่าย</p>
            </div>
            <div className="legend">
              <span className="lg"><span className="sw" style={{ background: 'var(--income)' }} />รายรับ</span>
              <span className="lg"><span className="sw" style={{ background: 'var(--expense)' }} />รายจ่าย</span>
            </div>
          </div>
          <TrendChart data={trendData} height={260} />
        </div>

        <div className="card" style={{ gridColumn: 'span 4' }}>
          <div className="card-head"><div><h3>ช่องทางรายรับ</h3><p>สูงสุด 4 หมวด</p></div></div>
          <BarList items={incomeCategories} />
        </div>
      </section>

      <div className="card">
        <div className="card-head"><div><h3>รายจ่ายตามหมวดหมู่</h3><p>เรียงจากมากไปน้อย</p></div></div>
        <BarList items={expenseCategories} />
      </div>
    </AppShell>
  );
}
