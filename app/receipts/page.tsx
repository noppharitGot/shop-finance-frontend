'use client';

import { FormEvent, useEffect, useState } from 'react';

import AppShell from '../components/app-shell';
import AuthRequired from '../components/auth-required';
import { clearStoredSessionAndRedirectToLogin, readStoredToken, readStoredUser, SessionUser } from '../components/session';

import ReceiptEditorPanel from './receipt-editor-panel';
import ReceiptListPanel from './receipt-list-panel';
import ReceiptReviewStyles from './receipt-review-styles';
import type { LineReceipt, ReceiptResponse, ReceiptForm, ReceiptsResponse } from './receipt-types';
import { emptyForm, receiptToForm, toIsoFromDateValue } from './receipt-utils';

export default function ReceiptsPage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [receipts, setReceipts] = useState<LineReceipt[]>([]);
  const [selectedReceiptId, setSelectedReceiptId] = useState<number | null>(null);
  const [selectedPageNumber, setSelectedPageNumber] = useState(1);
  const [form, setForm] = useState<ReceiptForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');
  const [tone, setTone] = useState<'success' | 'error' | 'neutral'>('neutral');

  const selectedReceipt = receipts.find((receipt) => receipt.id === selectedReceiptId) ?? receipts[0] ?? null;

  useEffect(() => {
    const savedToken = readStoredToken();
    setUser(readStoredUser());
    if (savedToken) {
      setToken(savedToken);
      return;
    }

    setToken('');
    setLoading(false);
  }, []);

  function handleLogout() {
    clearStoredSessionAndRedirectToLogin('/receipts');
  }

  function expireSession() {
    clearStoredSessionAndRedirectToLogin('/receipts');
  }

  async function refreshReceipts(currentToken: string, preserveSelection = true) {
    setLoading(true);
    setLoadError('');
    try {
      const response = await fetch('/api/line-receipts?limit=50', {
        headers: {
          Authorization: `Bearer ${currentToken}`,
        },
        cache: 'no-store',
      });
      const data = (await response.json()) as ReceiptsResponse;
      if (!response.ok) {
        if (response.status === 401) {
          expireSession();
          return;
        }
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      const nextReceipts = Array.isArray(data.receipts) ? data.receipts : [];
      setReceipts(nextReceipts);

      const nextSelected = preserveSelection
        ? nextReceipts.find((receipt) => receipt.id === selectedReceiptId) ?? nextReceipts[0] ?? null
        : nextReceipts[0] ?? null;

      setSelectedReceiptId(nextSelected?.id ?? null);
      setForm(receiptToForm(nextSelected));
      setSelectedPageNumber(1);
    } catch (error) {
      const nextError = error instanceof Error ? error.message : 'โหลดรายการใบเสร็จไม่สำเร็จ';
      setLoadError(nextError);
      setMessage(nextError);
      setTone('error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!token) {
      return;
    }
    void refreshReceipts(token, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    setForm(receiptToForm(selectedReceipt));
  }, [selectedReceiptId, selectedReceipt]);

  useEffect(() => {
    if (!token || !selectedReceiptId) {
      return;
    }

    let active = true;

    async function loadReceiptDetails() {
      try {
        const response = await fetch(`/api/line-receipts/${selectedReceiptId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: 'no-store',
        });
        const data = (await response.json()) as ReceiptResponse;
        if (!response.ok) {
          if (response.status === 401 && active) {
            expireSession();
          }
          return;
        }
        if (!data.receipt || !active) {
          return;
        }
        setReceipts((current) => current.map((receipt) => (receipt.id === selectedReceiptId ? data.receipt : receipt)));
        setForm(receiptToForm(data.receipt));
        setSelectedPageNumber((current) => {
          const maxPage = data.receipt.pages?.length || data.receipt.page_count || 1;
          return current > maxPage ? 1 : current;
        });
      } catch {
        // Keep list data if detail refresh fails.
      }
    }

    void loadReceiptDetails();
    return () => {
      active = false;
    };
  }, [selectedReceiptId, token]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !selectedReceipt) {
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      const parsedAmount = form.totalAmount.trim() ? Number(form.totalAmount) : null;
      if (form.totalAmount.trim() && (!Number.isFinite(parsedAmount) || parsedAmount === null || parsedAmount < 0)) {
        throw new Error('ยอดเงินไม่ถูกต้อง');
      }

      const response = await fetch(`/api/line-receipts/${selectedReceipt.id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          receipt_title: form.receiptTitle.trim(),
          total_amount: parsedAmount,
          receipt_date: form.receiptDate ? toIsoFromDateValue(form.receiptDate) : '',
          vendor_name: form.vendorName.trim(),
          currency_code: form.currencyCode.trim().toUpperCase() || 'THB',
          ocr_text: form.ocrText,
        }),
      });

      const data = (await response.json()) as ReceiptResponse;
      if (!response.ok) {
        if (response.status === 401) {
          expireSession();
          return;
        }
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      setMessage('บันทึกข้อมูลใบเสร็จแล้ว');
      setTone('success');
      await refreshReceipts(token);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'บันทึกใบเสร็จไม่สำเร็จ');
      setTone('error');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirm() {
    if (!token || !selectedReceipt) {
      return;
    }

    setConfirming(true);
    setMessage('');

    try {
      const parsedAmount = form.totalAmount.trim() ? Number(form.totalAmount) : null;
      if (form.totalAmount.trim() && (!Number.isFinite(parsedAmount) || parsedAmount === null || parsedAmount < 0)) {
        throw new Error('ยอดเงินไม่ถูกต้อง');
      }

      const response = await fetch(`/api/line-receipts/${selectedReceipt.id}/confirm`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          receipt_title: form.receiptTitle.trim(),
          total_amount: parsedAmount,
          receipt_date: form.receiptDate ? toIsoFromDateValue(form.receiptDate) : '',
          vendor_name: form.vendorName.trim(),
          currency_code: form.currencyCode.trim().toUpperCase() || 'THB',
          ocr_text: form.ocrText,
        }),
      });

      const data = (await response.json()) as ReceiptResponse;
      if (!response.ok) {
        if (response.status === 401) {
          expireSession();
          return;
        }
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      setMessage(
        data.notification_sent
          ? 'ยืนยันข้อมูลแล้ว และส่งสรุปกลับไปที่ LINE แล้ว'
          : `ยืนยันข้อมูลแล้ว แต่ส่ง LINE ไม่สำเร็จ${data.notification_error ? `: ${data.notification_error}` : ''}`,
      );
      setTone(data.notification_sent ? 'success' : 'neutral');
      await refreshReceipts(token);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'ยืนยันข้อมูลไม่สำเร็จ');
      setTone('error');
    } finally {
      setConfirming(false);
    }
  }

  if (token === null) {
    return null;
  }

  if (!token && !loading) {
    return <AuthRequired />;
  }

  return (
    <AppShell title="ใบเสร็จ" subtitle="ตรวจ OCR, แก้ฟิล, และยืนยันกลับ LINE จากหน้านี้โดยตรง" user={user} onLogout={handleLogout}>
      <section className="receipt-review-shell">
        <section className="receipt-review-card">
          <div className="hero">
            <div>
              <p className="eyebrow">Shop Finance Manager</p>
              <h1>ตรวจสอบใบเสร็จ</h1>
              <p className="lede">ตรวจข้อมูลที่เข้ามาจาก LINE, แก้ไขก่อนยืนยัน, แล้วส่งสรุปกลับไปในแชตได้จากหน้านี้</p>
            </div>
            <a className="back-link" href="/dashboard">
              กลับหน้าภาพรวม
            </a>
          </div>

          {!token ? (
            <AuthRequired compact />
          ) : loading ? (
            <p className="muted">กำลังโหลดใบเสร็จ...</p>
          ) : (
            <div className="receipt-layout">
              <ReceiptListPanel
                receipts={receipts}
                selectedReceiptId={selectedReceipt?.id ?? null}
                loadError={loadError}
                onRefresh={() => void refreshReceipts(token)}
                onSelect={(receipt) => {
                  setSelectedReceiptId(receipt.id);
                  setForm(receiptToForm(receipt));
                  setLoadError('');
                  setMessage('');
                }}
              />

              <ReceiptEditorPanel
                token={token}
                selectedReceipt={selectedReceipt}
                selectedPageNumber={selectedPageNumber}
                form={form}
                emptyStateMessage={loadError ? 'โหลดรายการใบเสร็จไม่สำเร็จ ลองรีเฟรชหรือเข้าสู่ระบบใหม่' : undefined}
                saving={saving}
                confirming={confirming}
                message={message}
                tone={tone}
                setForm={setForm}
                setSelectedPageNumber={setSelectedPageNumber}
                onSave={handleSave}
                onConfirm={handleConfirm}
              />
            </div>
          )}
        </section>

        <ReceiptReviewStyles />
      </section>
    </AppShell>
  );
}
