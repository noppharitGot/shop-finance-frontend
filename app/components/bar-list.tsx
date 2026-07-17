import { formatTHB } from './format';

export type BarItem = { label: string; value: number; color?: string };

export default function BarList({ items }: { items: BarItem[] }) {
  if (!items.length) {
    return <div className="empty-state">ยังไม่มีข้อมูล</div>;
  }
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <div className="bar-list">
      {items.map((item) => (
        <div className="bar-row" key={item.label}>
          <span className="label" title={item.label}>{item.label}</span>
          <span className="bar-track">
            <span className="bar-fill" style={{ width: `${(item.value / max) * 100}%`, background: item.color ?? 'var(--accent)' }} />
          </span>
          <span className="val">{formatTHB(item.value)}</span>
        </div>
      ))}
    </div>
  );
}
