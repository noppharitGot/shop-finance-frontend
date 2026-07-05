'use client';

import { FormEvent, useEffect, useState } from 'react';

import AppShell from '../components/app-shell';
import AuthRequired from '../components/auth-required';
import { formatTHBCurrency } from '../components/currency';
import { DateTimeStack } from '../components/date-time';
import { clearStoredSessionAndRedirectToLogin, readStoredToken, readStoredUser, SessionUser } from '../components/session';

type Transaction = {
  id: number;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  description: string;
  occurred_at: string;
};

type TransactionsResponse = {
  transactions: Transaction[];
  transaction?: Transaction;
  error?: string;
};

type TransactionForm = {
  type: 'income' | 'expense';
  amount: string;
  category: string;
  description: string;
  occurred_at: string;
};

const initialForm: TransactionForm = {
  type: 'expense',
  amount: '',
  category: '',
  description: '',
  occurred_at: new Date().toISOString().slice(0, 16),
};

export default function TransactionsPage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [form, setForm] = useState<TransactionForm>(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function loadTransactions(currentToken: string) {
    setLoading(true);
    try {
      const response = await fetch('/api/transactions?limit=50', {
        headers: { Authorization: `Bearer ${currentToken}` },
        cache: 'no-store',
      });
      const data = (await response.json()) as TransactionsResponse;
      if (!response.ok) {
        if (response.status === 401) {
          clearStoredSessionAndRedirectToLogin('/transactions');
          return;
        }
        throw new Error(data.error || `HTTP ${response.status}`);
      }
      setTransactions(data.transactions ?? []);
      setMessage('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'โหลดรายการไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const nextToken = readStoredToken();
    const nextUser = readStoredUser();
    setToken(nextToken);
    setUser(nextUser);
    if (!nextToken) {
      setToken('');
      setLoading(false);
      return;
    }
    void loadTransactions(nextToken);
  }, []);

  function handleLogout() {
    clearStoredSessionAndRedirectToLogin('/transactions');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      return;
    }

    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage('จำนวนเงินไม่ถูกต้อง');
      return;
    }
    if (!form.category.trim()) {
      setMessage('กรุณากรอกหมวดหมู่');
      return;
    }

    setSaving(true);
    try {
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: form.type,
          amount,
          category: form.category.trim(),
          description: form.description.trim(),
          occurred_at: new Date(form.occurred_at).toISOString(),
        }),
      });
      const data = (await response.json()) as TransactionsResponse;
      if (!response.ok) {
        if (response.status === 401) {
          clearStoredSessionAndRedirectToLogin('/transactions');
          return;
        }
        throw new Error(data.error || `HTTP ${response.status}`);
      }
      setForm({ ...initialForm, occurred_at: new Date().toISOString().slice(0, 16) });
      await loadTransactions(token);
      setMessage('บันทึกรายการแล้ว');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'บันทึกรายการไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  }

  if (token === null) {
    return null;
  }

  if (!token) {
    return <AuthRequired />;
  }

  return (
    <AppShell title="รายการบัญชี" subtitle="เพิ่มรายการใหม่และดูรายการล่าสุดแบบแยกหน้า" user={user} onLogout={handleLogout}>
      {message ? <div className="alert alert-info">{message}</div> : null}
      <div className="row g-4">
        <div className="col-12 col-xl-5">
          <div className="card shadow-sm">
            <div className="card-body">
              <h3 className="h5 mb-3">เพิ่มรายการบัญชี</h3>
              <form className="d-grid gap-3" onSubmit={handleSubmit}>
                <div>
                  <label className="form-label">ประเภทรายการ</label>
                  <select className="form-select" value={form.type} onChange={(event) => setForm((current) => ({ ...current, type: event.target.value as TransactionForm['type'] }))}>
                    <option value="expense">รายจ่าย</option>
                    <option value="income">รายรับ</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">จำนวนเงิน</label>
                  <input className="form-control" type="number" min="0" step="0.01" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} />
                </div>
                <div>
                  <label className="form-label">หมวดหมู่</label>
                  <input className="form-control" value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} />
                </div>
                <div>
                  <label className="form-label">รายละเอียด</label>
                  <input className="form-control" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
                </div>
                <div>
                  <label className="form-label">วันที่และเวลา</label>
                  <input className="form-control" type="datetime-local" value={form.occurred_at} onChange={(event) => setForm((current) => ({ ...current, occurred_at: event.target.value }))} />
                </div>
                <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'กำลังบันทึก...' : 'บันทึกรายการ'}</button>
              </form>
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-7">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h3 className="h5 mb-0">รายการล่าสุด</h3>
                <button className="btn btn-outline-secondary btn-sm" type="button" onClick={() => void loadTransactions(token)}>รีเฟรช</button>
              </div>
              {loading ? (
                <p className="text-body-secondary mb-0">กำลังโหลดรายการ...</p>
              ) : !transactions.length ? (
                <p className="text-body-secondary mb-0">ยังไม่มีรายการ</p>
              ) : (
                <div className="table-responsive">
                  <table className="table align-middle">
                    <thead>
                      <tr>
                        <th>รายละเอียด</th>
                        <th>หมวดหมู่</th>
                        <th>ประเภท</th>
                        <th>วันที่</th>
                        <th className="text-end">จำนวนเงิน</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((item) => (
                        <tr key={item.id}>
                          <td>{item.description || '-'}</td>
                          <td>{item.category}</td>
                          <td>{item.type === 'income' ? 'รายรับ' : 'รายจ่าย'}</td>
                          <td>
                            <DateTimeStack value={item.occurred_at} />
                          </td>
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
      </div>
    </AppShell>
  );
}
