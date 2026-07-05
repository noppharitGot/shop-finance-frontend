'use client';

import type { LineReceipt } from './receipt-types';
import { inferReceiptTitle, inferVendorName } from './receipt-utils';

type ReceiptListPanelProps = {
  receipts: LineReceipt[];
  selectedReceiptId: number | null;
  loadError?: string;
  onRefresh: () => void;
  onSelect: (receipt: LineReceipt) => void;
};

export default function ReceiptListPanel({
  receipts,
  selectedReceiptId,
  loadError,
  onRefresh,
  onSelect,
}: ReceiptListPanelProps) {
  return (
    <aside className="receipt-list">
      <div className="list-head">
        <h2>รายการที่เข้ามา</h2>
        <button type="button" className="ghost-button" onClick={onRefresh}>
          รีเฟรช
        </button>
      </div>
      {loadError ? (
        <div className="list-error-state">
          <p className="feedback error">{loadError}</p>
        </div>
      ) : !receipts.length ? (
        <p className="muted">ยังไม่มีใบเสร็จเข้ามา</p>
      ) : (
        receipts.map((receipt) => (
          <button
            key={receipt.id}
            type="button"
            className={`receipt-list-item ${selectedReceiptId === receipt.id ? 'active' : ''}`}
            onClick={() => onSelect(receipt)}
          >
            <strong>{inferReceiptTitle(receipt) || `ใบเสร็จ #${receipt.id}`}</strong>
            <span>{inferVendorName(receipt) || 'ไม่พบชื่อร้าน'}</span>
            <small>{(receipt.page_count || 1) > 1 ? `${receipt.page_count} แผ่น` : '1 แผ่น'}</small>
            <small>{receipt.confirmed_at ? `ยืนยันแล้วโดย ${receipt.confirmed_by_username || '-'}` : 'ยังไม่ยืนยัน'}</small>
          </button>
        ))
      )}
    </aside>
  );
}
