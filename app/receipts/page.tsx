'use client';

import { FormEvent, useEffect, useState } from 'react';

import AppShell from '../components/app-shell';
import AuthRequired from '../components/auth-required';
import { formatTHB, formatDateTime } from '../components/format';
import { IconReceipt } from '../components/icons';
import StatusChip, { StatusTone } from '../components/status-chip';
import { clearStoredSessionAndRedirectToLogin, readStoredToken, readStoredUser, SessionUser } from '../components/session';

type LineReceipt = {
  id: number;
  receipt_title: string;
  total_amount?: number;
  receipt_date?: string;
  vendor_name: string;
  currency_code: string;
  ocr_text: string;
  processing_status: string;
  linked_transaction_id?: number;
  page_count: number;
  created_at: string;
};

type ReceiptsResponse = { receipts: LineReceipt[]; error?: string };

type EditForm = {
  receiptTitle: string;
  totalAmount: string;
  vendorName: string;
  currencyCode: string;
};

function statusTone(status: string): StatusTone {
  if (status === 'processed') return 'good';
  if (status === 'failed') return 'critical';
  return 'warning';
}

function statusLabel(status: string) {
  if (status === 'processed') return 'ตรวจแล้ว';
  if (status === 'failed') return 'อ่านไม่สำเร็จ';
  if (status === 'processing') return 'กำลังประมวลผล';
  return 'รอตรวจสอบ';
}

function toEditForm(receipt: LineReceipt | null): EditForm {
  if (!receipt) return { receiptTitle: '', totalAmount: '', vendorName: '', currencyCode: 'THB' };
  return {
    receiptTitle: receipt.receipt_title ?? '',
    totalAmount: typeof receipt.total_amount === 'number' ? String(receipt.total_amount) : '',
    vendorName: receipt.vendor_name ?? '',
    currencyCode: receipt.currency_code || 'THB',
  };
}

export default function ReceiptsPage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [receipts, setReceipts] = useState<LineReceipt[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'processed'>('all');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState<EditForm>(toEditForm(null));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [tone, setTone] = useState<'error' | 'success'>('error');
  const [imagePage, setImagePage] = useState(1);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState('');

  useEffect(() => {
    const nextToken = readStoredToken();
    setUser(readStoredUser());
    setToken(nextToken);
    if (!nextToken) {
      setToken('');
      setLoading(false);
    }
  }, []);

  async function loadReceipts(currentToken: string, preserveSelection: boolean) {
    setLoading(true);
    setLoadError('');
    try {
      const response = await fetch('/api/line-receipts?limit=50', {
        headers: { Authorization: `Bearer ${currentToken}` },
        cache: 'no-store',
      });
      const data = (await response.json()) as ReceiptsResponse;
      if (!response.ok) {
        if (response.status === 401) {
          clearStoredSessionAndRedirectToLogin('/receipts');
          return;
        }
        throw new Error(data.error || `HTTP ${response.status}`);
      }
      const list = Array.isArray(data.receipts) ? data.receipts : [];
      setReceipts(list);
      const next = preserveSelection ? list.find((item) => item.id === selectedId) ?? list[0] ?? null : list[0] ?? null;
      if (next?.id !== selectedId) setImagePage(1);
      setSelectedId(next?.id ?? null);
      setForm(toEditForm(next));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'โหลดรายการใบเสร็จไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!token) return;
    void loadReceipts(token, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const filtered = receipts.filter((receipt) => {
    if (filter === 'all') return true;
    if (filter === 'pending') return receipt.processing_status !== 'processed';
    return receipt.processing_status === 'processed';
  });
  const selected = receipts.find((receipt) => receipt.id === selectedId) ?? null;

  function selectReceipt(receipt: LineReceipt) {
    setSelectedId(receipt.id);
    setForm(toEditForm(receipt));
    setMessage('');
    setImagePage(1);
  }

  useEffect(() => {
    if (!token || !selectedId) {
      setImageUrl(null);
      return;
    }
    let cancelled = false;
    let objectUrl: string | null = null;
    setImageError('');
    fetch(`/api/line-receipts/${selectedId}/image?page=${imagePage}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setImageUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) {
          setImageUrl(null);
          setImageError('โหลดรูปใบเสร็จไม่สำเร็จ');
        }
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [token, selectedId, imagePage]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !selected) return;

    setSaving(true);
    setMessage('');
    try {
      const parsedAmount = form.totalAmount.trim() ? Number(form.totalAmount) : null;
      if (form.totalAmount.trim() && (!Number.isFinite(parsedAmount) || (parsedAmount ?? 0) < 0)) {
        throw new Error('กรอกจำนวนเงินให้ถูกต้อง');
      }

      const response = await fetch(`/api/line-receipts/${selected.id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receipt_title: form.receiptTitle.trim(),
          total_amount: parsedAmount,
          vendor_name: form.vendorName.trim(),
          currency_code: form.currencyCode.trim().toUpperCase() || 'THB',
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        if (response.status === 401) {
          clearStoredSessionAndRedirectToLogin('/receipts');
          return;
        }
        throw new Error(data.error || `HTTP ${response.status}`);
      }
      setMessage('บันทึกใบเสร็จแล้ว');
      setTone('success');
      void loadReceipts(token, true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'บันทึกใบเสร็จไม่สำเร็จ');
      setTone('error');
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    clearStoredSessionAndRedirectToLogin('/receipts');
  }

  if (token === null) return null;
  if (!token) return <AuthRequired />;

  const pendingCount = receipts.filter((r) => r.processing_status !== 'processed').length;
  const processedCount = receipts.filter((r) => r.processing_status === 'processed').length;

  return (
    <AppShell title="ใบเสร็จ" subtitle="ตรวจสอบผล OCR จาก LINE ก่อนยืนยันเข้าเป็นรายการบัญชี" user={user} onLogout={handleLogout}>
      <div className="card">
        <div className="card-head">
          <div>
            <h3>ใบเสร็จจาก LINE OA</h3>
            <p>ทั้งหมด {receipts.length} รายการ</p>
          </div>
          <div className="seg">
            <button type="button" className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>ทั้งหมด ({receipts.length})</button>
            <button type="button" className={filter === 'pending' ? 'active' : ''} onClick={() => setFilter('pending')}>รอตรวจสอบ ({pendingCount})</button>
            <button type="button" className={filter === 'processed' ? 'active' : ''} onClick={() => setFilter('processed')}>ตรวจแล้ว ({processedCount})</button>
          </div>
        </div>

        {loadError ? <div className="alert alert-error" style={{ marginBottom: 14 }}>{loadError}</div> : null}

        {!loading && !filtered.length ? (
          <div className="empty-state">ยังไม่มีใบเสร็จในหมวดนี้</div>
        ) : (
          <div className="grid cols-12">
            <div style={{ gridColumn: 'span 5', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filtered.map((receipt) => (
                <button
                  key={receipt.id}
                  type="button"
                  onClick={() => selectReceipt(receipt)}
                  className="card"
                  style={{
                    textAlign: 'left',
                    cursor: 'pointer',
                    padding: 14,
                    borderColor: receipt.id === selectedId ? 'var(--accent)' : 'var(--border)',
                    boxShadow: receipt.id === selectedId ? '0 0 0 1px var(--accent)' : 'var(--shadow)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
                    <div>
                      <strong style={{ fontSize: 13 }}>{receipt.receipt_title || receipt.vendor_name || `ใบเสร็จ #${receipt.id}`}</strong>
                      <div className="note" style={{ marginTop: 3 }}>{formatDateTime(receipt.created_at)}</div>
                    </div>
                    <StatusChip tone={statusTone(receipt.processing_status)} label={statusLabel(receipt.processing_status)} />
                  </div>
                  {typeof receipt.total_amount === 'number' ? (
                    <div style={{ marginTop: 8, fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>{formatTHB(receipt.total_amount)}</div>
                  ) : null}
                </button>
              ))}
            </div>

            <div style={{ gridColumn: 'span 7' }}>
              {!selected ? (
                <div className="empty-state">เลือกใบเสร็จด้านซ้ายเพื่อตรวจและแก้ข้อมูล</div>
              ) : (
                <form className="card" style={{ background: 'var(--surface-2)' }} onSubmit={handleSave}>
                  <div className="card-head">
                    <div>
                      <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}><IconReceipt size={16} />ตรวจแก้ใบเสร็จ</h3>
                      <p>แก้ข้อมูลที่ OCR ดึงมา แล้วบันทึกกลับเข้า receipt record</p>
                    </div>
                    <StatusChip tone={statusTone(selected.processing_status)} label={statusLabel(selected.processing_status)} />
                  </div>

                  {message ? <div className={`alert ${tone === 'error' ? 'alert-error' : 'alert-success'}`} style={{ marginBottom: 14 }}>{message}</div> : null}

                  {selected.linked_transaction_id ? (
                    <div className="alert alert-info" style={{ marginBottom: 14 }}>ใบเสร็จนี้ถูกผูกกับรายการบัญชี #{selected.linked_transaction_id} แล้ว</div>
                  ) : null}

                  <div className="field" style={{ marginBottom: 14 }}>
                    <label>รูปใบเสร็จ{selected.page_count > 1 ? ` (หน้า ${imagePage}/${selected.page_count})` : ''}</label>
                    {imageError ? (
                      <div className="alert alert-error">{imageError}</div>
                    ) : imageUrl ? (
                      <img
                        src={imageUrl}
                        alt="ใบเสร็จ"
                        style={{ maxWidth: '100%', maxHeight: 420, borderRadius: 8, border: '1px solid var(--border)', objectFit: 'contain' }}
                      />
                    ) : (
                      <div className="empty-state">กำลังโหลดรูป...</div>
                    )}
                    {selected.page_count > 1 ? (
                      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                        <button
                          type="button"
                          className="btn"
                          disabled={imagePage <= 1}
                          onClick={() => setImagePage((current) => Math.max(1, current - 1))}
                        >
                          ก่อนหน้า
                        </button>
                        <button
                          type="button"
                          className="btn"
                          disabled={imagePage >= selected.page_count}
                          onClick={() => setImagePage((current) => Math.min(selected.page_count, current + 1))}
                        >
                          ถัดไป
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <div className="form-grid">
                    <div className="field">
                      <label>หัวบิล</label>
                      <input value={form.receiptTitle} onChange={(event) => setForm((current) => ({ ...current, receiptTitle: event.target.value }))} />
                    </div>
                    <div className="field">
                      <label>ผู้ขาย</label>
                      <input value={form.vendorName} onChange={(event) => setForm((current) => ({ ...current, vendorName: event.target.value }))} />
                    </div>
                    <div className="field">
                      <label>จำนวนเงิน</label>
                      <input type="number" step="0.01" value={form.totalAmount} onChange={(event) => setForm((current) => ({ ...current, totalAmount: event.target.value }))} />
                    </div>
                    <div className="field">
                      <label>สกุลเงิน</label>
                      <input value={form.currencyCode} onChange={(event) => setForm((current) => ({ ...current, currencyCode: event.target.value }))} />
                    </div>
                  </div>

                  {selected.ocr_text ? (
                    <div className="field" style={{ marginTop: 14 }}>
                      <label>ข้อความ OCR (อ่านอย่างเดียว)</label>
                      <textarea value={selected.ocr_text} readOnly rows={4} style={{ resize: 'vertical' }} />
                    </div>
                  ) : null}

                  <div style={{ marginTop: 14 }}>
                    <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'กำลังบันทึก...' : 'บันทึกใบเสร็จ'}</button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
