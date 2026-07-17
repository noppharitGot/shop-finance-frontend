'use client';

import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';

import AppShell from '../components/app-shell';
import AuthRequired from '../components/auth-required';
import { formatTHB, formatDateShort, toDateTimeLocalValue, toIsoFromLocalValue } from '../components/format';
import { IconArrowDown, IconArrowUp, IconPlus, IconSearch } from '../components/icons';
import { clearStoredSessionAndRedirectToLogin, readStoredToken, readStoredUser, SessionUser } from '../components/session';

const CATEGORY_OPTIONS = [
  { value: 'sales', label: 'ยอดขาย' },
  { value: 'supplies', label: 'ของใช้' },
  { value: 'rent', label: 'ค่าเช่า' },
  { value: 'utilities', label: 'ค่าสาธารณูปโภค' },
  { value: 'wages', label: 'ค่าจ้าง' },
  { value: 'transport', label: 'เดินทาง' },
  { value: 'marketing', label: 'การตลาด' },
  { value: 'other', label: 'อื่น ๆ' },
];

type Transaction = {
  id: number;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  description: string;
  occurred_at: string;
};

type TransactionsResponse = {
  transactions: Transaction[];
  total_count: number;
  page: number;
  total_pages: number;
  error?: string;
};

type FormState = {
  type: 'income' | 'expense';
  amount: string;
  category: string;
  description: string;
  occurredAt: string;
};

function emptyForm(): FormState {
  return { type: 'income', amount: '', category: 'sales', description: '', occurredAt: toDateTimeLocalValue(new Date()) };
}

export default function TransactionsPage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [rows, setRows] = useState<Transaction[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [submitting, setSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState('');
  const [formTone, setFormTone] = useState<'error' | 'success'>('error');

  useEffect(() => {
    const nextToken = readStoredToken();
    setUser(readStoredUser());
    setToken(nextToken);
    if (!nextToken) {
      setToken('');
      setLoading(false);
    }
  }, []);

  const load = useCallback(
    async (currentToken: string, currentPage: number, type: 'all' | 'income' | 'expense', search: string) => {
      setLoading(true);
      setLoadError('');
      try {
        const params = new URLSearchParams({ page: String(currentPage), limit: '20' });
        if (type !== 'all') params.set('type', type);
        if (search.trim()) params.set('q', search.trim());

        const response = await fetch(`/api/transactions?${params.toString()}`, {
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
        setRows(Array.isArray(data.transactions) ? data.transactions : []);
        setTotalCount(data.total_count ?? 0);
        setTotalPages(Math.max(1, data.total_pages ?? 1));
      } catch (error) {
        setLoadError(error instanceof Error ? error.message : 'โหลดรายการไม่สำเร็จ');
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!token) return;
    void load(token, page, typeFilter, query);
  }, [token, page, typeFilter, query, load]);

  function handleFilterChange(next: 'all' | 'income' | 'expense') {
    setTypeFilter(next);
    setPage(1);
  }

  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  function handleSearchInput(value: string) {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      setQuery(value);
      setPage(1);
    }, 300);
  }

  async function handleAddTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;

    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormMessage('กรอกจำนวนเงินที่มากกว่า 0');
      setFormTone('error');
      return;
    }

    setSubmitting(true);
    setFormMessage('');
    try {
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: form.type,
          amount,
          category: form.category,
          description: form.description.trim(),
          occurred_at: toIsoFromLocalValue(form.occurredAt),
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        if (response.status === 401) {
          clearStoredSessionAndRedirectToLogin('/transactions');
          return;
        }
        throw new Error(data.error || `HTTP ${response.status}`);
      }
      setForm(emptyForm());
      setFormMessage('บันทึกรายการแล้ว');
      setFormTone('success');
      setShowForm(false);
      void load(token, 1, typeFilter, query);
      setPage(1);
    } catch (error) {
      setFormMessage(error instanceof Error ? error.message : 'บันทึกรายการไม่สำเร็จ');
      setFormTone('error');
    } finally {
      setSubmitting(false);
    }
  }

  function handleLogout() {
    clearStoredSessionAndRedirectToLogin('/transactions');
  }

  if (token === null) return null;
  if (!token) return <AuthRequired />;

  return (
    <AppShell title="รายการบัญชี" subtitle="เพิ่มและค้นหารายการรายรับ–รายจ่ายทั้งหมด" user={user} onLogout={handleLogout}>
      <div className="card">
        <div className="card-head">
          <div>
            <h3>รายการบัญชีทั้งหมด</h3>
            <p>ทั้งหมด {totalCount.toLocaleString('en-US')} รายการ</p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setShowForm((current) => !current)}>
            <IconPlus />
            เพิ่มรายการ
          </button>
        </div>

        {showForm ? (
          <form className="card" style={{ background: 'var(--surface-2)', marginBottom: 16 }} onSubmit={handleAddTransaction}>
            {formMessage ? <div className={`alert ${formTone === 'error' ? 'alert-error' : 'alert-success'}`} style={{ marginBottom: 12 }}>{formMessage}</div> : null}
            <div className="form-grid">
              <div className="field">
                <label>ประเภท</label>
                <select value={form.type} onChange={(event) => setForm((current) => ({ ...current, type: event.target.value as 'income' | 'expense' }))}>
                  <option value="income">รายรับ</option>
                  <option value="expense">รายจ่าย</option>
                </select>
              </div>
              <div className="field">
                <label>จำนวนเงิน</label>
                <input type="number" step="0.01" min="0" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} placeholder="1200.00" required />
              </div>
              <div className="field">
                <label>หมวดหมู่</label>
                <select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}>
                  {CATEGORY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>วันที่/เวลา</label>
                <input type="datetime-local" value={form.occurredAt} onChange={(event) => setForm((current) => ({ ...current, occurredAt: event.target.value }))} required />
              </div>
              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <label>รายละเอียด (ถ้ามี)</label>
                <input value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="โน้ตเพิ่มเติม" />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'กำลังบันทึก...' : 'บันทึกรายการ'}</button>
              <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>ยกเลิก</button>
            </div>
          </form>
        ) : null}

        <div className="filter-row">
          <div className="searchbox" style={{ flex: 1, maxWidth: 280 }}>
            <IconSearch />
            <input placeholder="ค้นหาหมวดหมู่หรือรายละเอียด..." onChange={(event) => handleSearchInput(event.target.value)} />
          </div>
          <div className="seg">
            <button type="button" className={typeFilter === 'all' ? 'active' : ''} onClick={() => handleFilterChange('all')}>ทั้งหมด</button>
            <button type="button" className={typeFilter === 'income' ? 'active' : ''} onClick={() => handleFilterChange('income')}>รายรับ</button>
            <button type="button" className={typeFilter === 'expense' ? 'active' : ''} onClick={() => handleFilterChange('expense')}>รายจ่าย</button>
          </div>
        </div>

        {loadError ? <div className="alert alert-error" style={{ marginBottom: 14 }}>{loadError}</div> : null}

        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>วันที่</th><th>ประเภท</th><th>หมวดหมู่</th><th>รายละเอียด</th><th className="num">จำนวนเงิน</th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td style={{ color: 'var(--ink-2)' }}>{formatDateShort(row.occurred_at)}</td>
                  <td>
                    <span className={`pill ${row.type}`}>
                      {row.type === 'income' ? <IconArrowUp /> : <IconArrowDown />}
                      {row.type === 'income' ? 'รายรับ' : 'รายจ่าย'}
                    </span>
                  </td>
                  <td style={{ color: 'var(--ink-2)' }}>{CATEGORY_OPTIONS.find((option) => option.value === row.category)?.label ?? row.category}</td>
                  <td>{row.description || '-'}</td>
                  <td className="num">{row.type === 'income' ? '+' : '-'}{formatTHB(row.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && !rows.length ? <div className="empty-state">ไม่มีรายการที่ตรงกับตัวกรองตอนนี้</div> : null}

        {totalPages > 1 ? (
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
            <button type="button" className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>ก่อนหน้า</button>
            <span className="note" style={{ display: 'flex', alignItems: 'center' }}>หน้า {page} / {totalPages}</span>
            <button type="button" className="btn btn-ghost" disabled={page >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}>ถัดไป</button>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
