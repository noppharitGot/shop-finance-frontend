'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import AppShell from '../components/app-shell';
import AuthRequired from '../components/auth-required';
import { formatTHBCurrency } from '../components/currency';
import { DateTimeStack } from '../components/date-time';
import { logFrontendDebug } from '../components/frontend-debug';
import { clearStoredSessionAndRedirectToLogin, readStoredToken, readStoredUser, SessionUser } from '../components/session';

type DashboardResponse = {
  user: SessionUser;
  summary: {
    total_income: number;
    total_expense: number;
    net_cashflow: number;
    transaction_count: number;
    category_totals: Array<{ category: string; type: string; amount: number }>;
    monthly_trend: Array<{ month: string; income: number; expense: number }>;
  };
  recent_transactions: Array<{ id: number; type: string; category: string; amount: number; occurred_at: string; description: string }>;
  line_receipts: Array<{ id: number; receipt_title: string; vendor_name: string; processing_status: string; created_at: string }>;
  ocr_status: { enabled: boolean; message: string };
  error?: string;
};

function collapseSingleCharacterTokens(value: string) {
  const fields = value.trim().split(/\s+/).filter(Boolean);
  if (fields.length < 4) {
    return value.trim();
  }

  const singleish = fields.filter((field) => Array.from(field).length <= 2).length;
  if ((singleish * 100) / fields.length < 60) {
    return fields.join(' ');
  }

  return fields.join('');
}

function displayReceiptTitle(receipt: DashboardResponse['line_receipts'][number]) {
  return collapseSingleCharacterTokens(receipt.receipt_title || receipt.vendor_name || `ใบเสร็จ #${receipt.id}`);
}

export default function DashboardPage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [message, setMessage] = useState('กำลังโหลดภาพรวม...');

  useEffect(() => {
    const nextToken = readStoredToken();
    const nextUser = readStoredUser();
    logFrontendDebug('dashboard_page_bootstrap', {
      hasToken: Boolean(nextToken),
      hasUser: Boolean(nextUser),
    });
    setToken(nextToken);
    setUser(nextUser);
    if (!nextToken) {
      setToken('');
      setMessage('ยังไม่พบ session login ในเบราว์เซอร์นี้');
      return;
    }

    void (async () => {
      try {
        logFrontendDebug('dashboard_fetch_start', {
          tokenLength: nextToken.length,
        });
        const response = await fetch('/api/dashboard', {
          headers: { Authorization: `Bearer ${nextToken}` },
          cache: 'no-store',
        });
        const data = (await response.json()) as DashboardResponse;
        if (!response.ok) {
          if (response.status === 401) {
            logFrontendDebug('dashboard_fetch_unauthorized', {
              status: response.status,
            });
            clearStoredSessionAndRedirectToLogin('/dashboard');
            return;
          }
          logFrontendDebug('dashboard_fetch_failed', {
            status: response.status,
            error: data.error ?? '',
          });
          throw new Error(data.error || `HTTP ${response.status}`);
        }
        logFrontendDebug('dashboard_fetch_ok', {
          userId: data.user.id,
          username: data.user.username,
          receiptCount: data.line_receipts?.length ?? 0,
          transactionCount: data.recent_transactions?.length ?? 0,
        });
        setDashboard(data);
        setMessage('');
      } catch (error) {
        logFrontendDebug('dashboard_fetch_exception', {
          error: error instanceof Error ? error.message : 'unknown',
        });
        setMessage(error instanceof Error ? error.message : 'โหลด dashboard ไม่สำเร็จ');
      }
    })();
  }, []);

  function handleLogout() {
    clearStoredSessionAndRedirectToLogin('/dashboard');
  }

  if (token === null) {
    return null;
  }

  if (!token) {
    return <AuthRequired />;
  }

  const summary = dashboard?.summary;
  const receipts = dashboard?.line_receipts ?? [];
  const recentTransactions = dashboard?.recent_transactions ?? [];

  return (
    <AppShell title="ภาพรวม" subtitle="ภาพรวมของร้าน, คิวใบเสร็จ, และทางลัดไปหน้าทำงานหลัก" user={user} onLogout={handleLogout}>
      {message ? <div className="alert alert-info">{message}</div> : null}

      <section className="row g-3 mb-4">
        <div className="col-12 col-md-6 col-xl-3">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <p className="text-body-tertiary text-uppercase small mb-2">กระแสเงินสดสุทธิ</p>
              <h3 className="h4 mb-0">{formatTHBCurrency(summary?.net_cashflow ?? 0)}</h3>
            </div>
          </div>
        </div>
        <div className="col-12 col-md-6 col-xl-3">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <p className="text-body-tertiary text-uppercase small mb-2">รายรับ</p>
              <h3 className="h4 mb-0">{formatTHBCurrency(summary?.total_income ?? 0)}</h3>
            </div>
          </div>
        </div>
        <div className="col-12 col-md-6 col-xl-3">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <p className="text-body-tertiary text-uppercase small mb-2">รายจ่าย</p>
              <h3 className="h4 mb-0">{formatTHBCurrency(summary?.total_expense ?? 0)}</h3>
            </div>
          </div>
        </div>
        <div className="col-12 col-md-6 col-xl-3">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <p className="text-body-tertiary text-uppercase small mb-2">จำนวนรายการ</p>
              <h3 className="h4 mb-0">{summary?.transaction_count ?? 0}</h3>
            </div>
          </div>
        </div>
      </section>

      <section className="row g-4">
        <div className="col-12 col-xl-7">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                  <h3 className="h5 mb-1">คิวใบเสร็จ</h3>
                  <p className="text-body-secondary mb-0">งานตรวจบิลถูกย้ายไปอยู่หน้าเฉพาะแล้ว</p>
                </div>
                <Link className="btn btn-primary btn-sm" href="/receipts">เปิดหน้าใบเสร็จ</Link>
              </div>

              {!receipts.length ? (
                <p className="text-body-secondary mb-0">ยังไม่มีใบเสร็จใหม่</p>
              ) : (
                <div className="list-group list-group-flush">
                  {receipts.slice(0, 5).map((receipt) => (
                    <div key={receipt.id} className="list-group-item px-0">
                      <div className="d-flex justify-content-between gap-3">
                        <div>
                          <strong>{displayReceiptTitle(receipt)}</strong>
                          <div className="text-body-secondary small">{receipt.processing_status}</div>
                        </div>
                        <small className="text-body-tertiary text-end">
                          <DateTimeStack value={receipt.created_at} />
                        </small>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-5">
          <div className="card shadow-sm mb-4">
            <div className="card-body">
              <h3 className="h5 mb-3">เมนูหลัก</h3>
              <div className="d-grid gap-2">
                <Link className="btn btn-outline-primary text-start" href="/transactions">รายการบัญชี: เพิ่มรายการและดูรายการล่าสุด</Link>
                <Link className="btn btn-outline-primary text-start" href="/reports">รายงาน: ดูยอดรวม, สัดส่วนหมวดหมู่, แนวโน้มรายเดือน</Link>
                <Link className="btn btn-outline-primary text-start" href="/receipts">ใบเสร็จ: ตรวจ OCR, แก้ข้อมูล, ยืนยันกลับ LINE</Link>
              </div>
            </div>
          </div>

          <div className="card shadow-sm">
            <div className="card-body">
              <h3 className="h5 mb-3">รายการล่าสุด</h3>
              {!recentTransactions.length ? (
                <p className="text-body-secondary mb-0">ยังไม่มีรายการบัญชี</p>
              ) : (
                <div className="list-group list-group-flush">
                  {recentTransactions.slice(0, 5).map((item) => (
                    <div key={item.id} className="list-group-item px-0">
                      <div className="d-flex justify-content-between gap-3">
                        <div>
                          <strong>{item.description || item.category}</strong>
                          <div className="text-body-secondary small">{item.type === 'income' ? 'รายรับ' : 'รายจ่าย'} • {item.category}</div>
                        </div>
                        <strong>{formatTHBCurrency(item.amount)}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
