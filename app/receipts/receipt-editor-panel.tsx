'use client';

import { useState } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';

import AuthorizedReceiptImage from '../components/authorized-receipt-image';
import { DateTimeStack } from '../components/date-time';
import ReceiptStatusBadges from '../components/receipt-status-badges';

import type { LineReceipt, ReceiptForm } from './receipt-types';

type ReceiptEditorPanelProps = {
  token: string;
  selectedReceipt: LineReceipt | null;
  selectedPageNumber: number;
  form: ReceiptForm;
  emptyStateMessage?: string;
  saving: boolean;
  confirming: boolean;
  message: string;
  tone: 'success' | 'error' | 'neutral';
  setForm: Dispatch<SetStateAction<ReceiptForm>>;
  setSelectedPageNumber: Dispatch<SetStateAction<number>>;
  onSave: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  onConfirm: () => Promise<void>;
};

export default function ReceiptEditorPanel({
  token,
  selectedReceipt,
  selectedPageNumber,
  form,
  emptyStateMessage,
  saving,
  confirming,
  message,
  tone,
  setForm,
  setSelectedPageNumber,
  onSave,
  onConfirm,
}: ReceiptEditorPanelProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);

  return (
    <section className="receipt-editor">
      {!selectedReceipt ? (
        <div className="empty-state">
          <p className="muted">{emptyStateMessage || 'เลือกใบเสร็จจากรายการด้านซ้าย'}</p>
          {message ? <p className={`feedback ${tone}`}>{message}</p> : null}
        </div>
      ) : (
        <form onSubmit={onSave}>
          <div className="editor-head">
            <div>
              <h2>ตรวจและยืนยันข้อมูล</h2>
              <p className="muted">
                สถานะ OCR: {selectedReceipt.processing_status}
                {selectedReceipt.page_count && selectedReceipt.page_count > 1 ? ` | ${selectedReceipt.page_count} แผ่น` : ''}
                {selectedReceipt.confirmed_at ? ' | ยืนยันแล้ว' : ''}
              </p>
              {selectedReceipt.confirmed_at ? (
                <p className="muted mb-0">
                  <DateTimeStack value={selectedReceipt.confirmed_at} />
                </p>
              ) : null}
            </div>
            <ReceiptStatusBadges
              confirmedAt={selectedReceipt.confirmed_at}
              linkedTransactionId={selectedReceipt.linked_transaction_id}
            />
          </div>

          <div className="editor-grid">
            <div className="image-panel">
              <button type="button" className="receipt-preview-button" onClick={() => setLightboxOpen(true)}>
                <AuthorizedReceiptImage
                  className="receipt-preview-image"
                  receiptId={selectedReceipt.id}
                  pageNumber={selectedPageNumber}
                  token={token}
                  alt={form.receiptTitle || 'รูปใบเสร็จ'}
                />
                <span className="receipt-preview-hint">แตะเพื่อดูรูปใหญ่</span>
              </button>
              {(selectedReceipt.pages?.length || 0) > 1 ? (
                <div className="page-strip">
                  {selectedReceipt.pages?.map((page) => (
                    <button
                      key={page.id}
                      type="button"
                      className={`page-chip ${selectedPageNumber === page.page_number ? 'active' : ''}`}
                      onClick={() => setSelectedPageNumber(page.page_number)}
                    >
                      แผ่น {page.page_number}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="field-panel">
              <label>
                หัวบิล
                <input value={form.receiptTitle} onChange={(event) => setForm((current) => ({ ...current, receiptTitle: event.target.value }))} />
              </label>
              <label>
                ร้านค้า
                <input value={form.vendorName} onChange={(event) => setForm((current) => ({ ...current, vendorName: event.target.value }))} />
              </label>
              <label>
                ยอดรวม
                <input type="number" step="0.01" min="0" value={form.totalAmount} onChange={(event) => setForm((current) => ({ ...current, totalAmount: event.target.value }))} />
              </label>
              <label>
                วันที่ในบิล
                <input type="date" value={form.receiptDate} onChange={(event) => setForm((current) => ({ ...current, receiptDate: event.target.value }))} />
              </label>
              <label>
                สกุลเงิน
                <input value={form.currencyCode} maxLength={8} onChange={(event) => setForm((current) => ({ ...current, currencyCode: event.target.value.toUpperCase() }))} />
              </label>
              <label>
                ข้อความ OCR
                <textarea value={form.ocrText} onChange={(event) => setForm((current) => ({ ...current, ocrText: event.target.value }))} />
              </label>
            </div>
          </div>

          <div className="actions">
            <button className="ghost-button" type="submit" disabled={saving}>
              {saving ? 'กำลังบันทึก...' : 'บันทึกก่อน'}
            </button>
            <button className="primary-button" type="button" onClick={() => void onConfirm()} disabled={confirming}>
              {confirming ? 'กำลังยืนยัน...' : 'ยืนยันและส่งกลับ LINE'}
            </button>
          </div>

          {message ? <p className={`feedback ${tone}`}>{message}</p> : null}
        </form>
      )}

      {selectedReceipt && lightboxOpen ? (
        <div className="receipt-lightbox" role="dialog" aria-modal="true" aria-label="ดูรูปใบเสร็จขนาดใหญ่" onClick={() => setLightboxOpen(false)}>
          <div className="receipt-lightbox-inner" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="receipt-lightbox-close" onClick={() => setLightboxOpen(false)}>
              ปิด
            </button>
            <AuthorizedReceiptImage
              className="receipt-lightbox-image"
              receiptId={selectedReceipt.id}
              pageNumber={selectedPageNumber}
              token={token}
              alt={form.receiptTitle || 'รูปใบเสร็จ'}
            />
          </div>
        </div>
      ) : null}
    </section>
  );
}
