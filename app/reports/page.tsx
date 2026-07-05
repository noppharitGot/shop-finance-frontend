'use client';

import { useEffect, useState } from 'react';

import AppShell from '../components/app-shell';
import AuthRequired from '../components/auth-required';
import { formatTHBCurrency } from '../components/currency';
import { clearStoredSessionAndRedirectToLogin, readStoredToken, readStoredUser, SessionUser } from '../components/session';

type SummaryResponse = {
  total_income: number;
  total_expense: number;
  net_cashflow: number;
  transaction_count: number;
  category_totals: Array<{ category: string; type: string; amount: number }>;
  monthly_trend: Array<{ month: string; income: number; expense: number }>;
  error?: string;
};

export default function ReportsPage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [message, setMessage] = useState('กำลังโหลดรายงาน...');

  useEffect(() => {
    const nextToken = readStoredToken();
    const nextUser = readStoredUser();
    setToken(nextToken);
    setUser(nextUser);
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

  if (token === null) {
    return null;
  }

  if (!token) {
    return <AuthRequired />;
  }

  return (
    <AppShell title="รายงาน" subtitle="สรุปยอดรวม, สัดส่วนหมวดหมู่, และแนวโน้มรายเดือน" user={user} onLogout={handleLogout}>
      {message ? <div className="alert alert-info">{message}</div> : null}

      <section className="row g-3 mb-4">
        <div className="col-12 col-md-6 col-xl-3">
          <div className="card shadow-sm h-100"><div className="card-body"><p className="small text-body-tertiary text-uppercase mb-2">รายรับ</p><h3 className="h4 mb-0">{formatTHBCurrency(summary?.total_income ?? 0)}</h3></div></div>
        </div>
        <div className="col-12 col-md-6 col-xl-3">
          <div className="card shadow-sm h-100"><div className="card-body"><p className="small text-body-tertiary text-uppercase mb-2">รายจ่าย</p><h3 className="h4 mb-0">{formatTHBCurrency(summary?.total_expense ?? 0)}</h3></div></div>
        </div>
        <div className="col-12 col-md-6 col-xl-3">
          <div className="card shadow-sm h-100"><div className="card-body"><p className="small text-body-tertiary text-uppercase mb-2">สุทธิ</p><h3 className="h4 mb-0">{formatTHBCurrency(summary?.net_cashflow ?? 0)}</h3></div></div>
        </div>
        <div className="col-12 col-md-6 col-xl-3">
          <div className="card shadow-sm h-100"><div className="card-body"><p className="small text-body-tertiary text-uppercase mb-2">จำนวนรายการ</p><h3 className="h4 mb-0">{summary?.transaction_count ?? 0}</h3></div></div>
        </div>
      </section>

      <div className="row g-4">
        <div className="col-12 col-xl-6">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <h3 className="h5 mb-3">ยอดรวมตามหมวดหมู่</h3>
              {!summary?.category_totals?.length ? (
                <p className="text-body-secondary mb-0">ยังไม่มีข้อมูลหมวดหมู่</p>
              ) : (
                <div className="table-responsive">
                  <table className="table align-middle">
                    <thead><tr><th>หมวดหมู่</th><th>ประเภท</th><th className="text-end">จำนวนเงิน</th></tr></thead>
                    <tbody>
                      {summary.category_totals.map((item) => (
                        <tr key={`${item.type}-${item.category}`}>
                          <td>{item.category}</td>
                          <td>{item.type === 'income' ? 'รายรับ' : 'รายจ่าย'}</td>
                          <td className="text-end">{formatTHBCurrency(item.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-6">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <h3 className="h5 mb-3">แนวโน้มรายเดือน</h3>
              {!summary?.monthly_trend?.length ? (
                <p className="text-body-secondary mb-0">ยังไม่มีข้อมูลรายเดือน</p>
              ) : (
                <div className="table-responsive">
                  <table className="table align-middle">
                    <thead><tr><th>เดือน</th><th className="text-end">รายรับ</th><th className="text-end">รายจ่าย</th></tr></thead>
                    <tbody>
                      {summary.monthly_trend.map((item) => (
                        <tr key={item.month}>
                          <td>{item.month}</td>
                          <td className="text-end">{formatTHBCurrency(item.income)}</td>
                          <td className="text-end">{formatTHBCurrency(item.expense)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
