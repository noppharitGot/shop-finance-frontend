'use client';

import { MouseEvent, useMemo, useRef, useState } from 'react';

import { formatTHB } from './format';

export type TrendPoint = { label: string; income: number; expense: number };

type TrendChartProps = {
  data: TrendPoint[];
  height?: number;
};

export default function TrendChart({ data, height = 230 }: TrendChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const width = 640;
  const padL = 46;
  const padR = 12;
  const padT = 14;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxV = useMemo(() => {
    const values = data.flatMap((point) => [point.income, point.expense]);
    const max = values.length ? Math.max(...values) : 0;
    return max > 0 ? max * 1.12 : 1;
  }, [data]);

  const x = (i: number) => padL + (data.length > 1 ? (i / (data.length - 1)) * plotW : plotW / 2);
  const y = (v: number) => padT + plotH - (v / maxV) * plotH;

  function buildPath(values: number[]) {
    return values.map((v, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(v)}`).join(' ');
  }

  function buildArea(values: number[]) {
    if (!values.length) return '';
    return `${buildPath(values)} L ${x(values.length - 1)} ${padT + plotH} L ${x(0)} ${padT + plotH} Z`;
  }

  function handleMove(event: MouseEvent<SVGRectElement>) {
    if (!svgRef.current || data.length === 0) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = (event.clientX - rect.left) * (width / rect.width);
    let idx = Math.round(((relX - padL) / plotW) * (data.length - 1));
    idx = Math.max(0, Math.min(data.length - 1, idx));
    setHoverIndex(idx);
  }

  if (!data.length) {
    return <div className="empty-state">ยังไม่มีข้อมูลแนวโน้ม เพิ่มรายการเพื่อเริ่มเห็นกราฟ</div>;
  }

  const steps = 4;
  const gridLines = Array.from({ length: steps + 1 }, (_, s) => (maxV * s) / steps);
  const hover = hoverIndex !== null ? data[hoverIndex] : null;
  const tooltipLeft = hoverIndex !== null ? `${(x(hoverIndex) / width) * 100}%` : '0%';
  const tooltipTop = hover ? `${(y(Math.max(hover.income, hover.expense)) / height) * 100}%` : '0%';

  return (
    <div className="chart-wrap">
      <svg ref={svgRef} width="100%" height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: 'visible' }}>
        {gridLines.map((v) => (
          <g key={v}>
            <line x1={padL} x2={width - padR} y1={y(v)} y2={y(v)} stroke="var(--grid)" strokeWidth={1} />
            <text x={padL - 8} y={y(v) + 3} textAnchor="end" fontSize={10} fill="var(--ink-muted)">
              {v >= 1000 ? `${Math.round(v / 1000)}k` : Math.round(v)}
            </text>
          </g>
        ))}
        {data.map((point, i) => (
          <text key={point.label} x={x(i)} y={height - 6} textAnchor="middle" fontSize={10} fill="var(--ink-muted)">
            {point.label}
          </text>
        ))}

        <path d={buildArea(data.map((d) => d.expense))} fill="var(--expense)" opacity={0.08} stroke="none" />
        <path d={buildPath(data.map((d) => d.expense))} fill="none" stroke="var(--expense)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        <path d={buildArea(data.map((d) => d.income))} fill="var(--income)" opacity={0.08} stroke="none" />
        <path d={buildPath(data.map((d) => d.income))} fill="none" stroke="var(--income)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        <circle cx={x(data.length - 1)} cy={y(data[data.length - 1].expense)} r={4} fill="var(--expense)" stroke="var(--surface)" strokeWidth={2} />
        <circle cx={x(data.length - 1)} cy={y(data[data.length - 1].income)} r={4} fill="var(--income)" stroke="var(--surface)" strokeWidth={2} />

        {hoverIndex !== null ? (
          <line x1={x(hoverIndex)} x2={x(hoverIndex)} y1={padT} y2={padT + plotH} stroke="var(--border-strong)" strokeWidth={1} />
        ) : null}

        <rect
          x={padL}
          y={padT}
          width={plotW}
          height={plotH}
          fill="transparent"
          onMouseMove={handleMove}
          onMouseLeave={() => setHoverIndex(null)}
        />
      </svg>

      <div className={`chart-tooltip ${hover ? 'show' : ''}`} style={{ left: tooltipLeft, top: tooltipTop }}>
        {hover ? (
          <>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>{hover.label}</div>
            <div className="row">
              <span className="sw" style={{ background: 'var(--income)' }} />
              รายรับ {formatTHB(hover.income)}
            </div>
            <div className="row">
              <span className="sw" style={{ background: 'var(--expense)' }} />
              รายจ่าย {formatTHB(hover.expense)}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
