type ReceiptStatusBadgeProps = {
  confirmedAt?: string;
  linkedTransactionId?: number;
};

function confirmationStatusLabel(confirmedAt?: string) {
  return confirmedAt ? 'ยืนยันแล้ว' : 'รอตรวจสอบ';
}

function accountingStatusLabel(linkedTransactionId?: number) {
  return linkedTransactionId ? `ผูกกับรายการ #${linkedTransactionId}` : 'ยังไม่ผูกรายการ';
}

export default function ReceiptStatusBadges({ confirmedAt, linkedTransactionId }: ReceiptStatusBadgeProps) {
  return (
    <div className="badge-group">
      <div className={`badge ${confirmedAt ? 'badge-success' : ''}`}>{confirmationStatusLabel(confirmedAt)}</div>
      <div className="badge badge-secondary">{accountingStatusLabel(linkedTransactionId)}</div>
    </div>
  );
}
