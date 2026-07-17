type IconProps = { size?: number };

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export function IconOverview({ size = 17 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...base}>
      <rect x="3" y="3" width="6.5" height="6.5" rx="1.5" />
      <rect x="10.5" y="3" width="6.5" height="6.5" rx="1.5" />
      <rect x="3" y="10.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="10.5" y="10.5" width="6.5" height="6.5" rx="1.5" />
    </svg>
  );
}

export function IconList({ size = 17 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...base}>
      <path d="M4 5h12M4 10h12M4 15h8" />
    </svg>
  );
}

export function IconReports({ size = 17 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...base}>
      <path d="M4 16V9M10 16V4M16 16v-6" />
    </svg>
  );
}

export function IconReceipt({ size = 17 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...base}>
      <path d="M5 3h10v14l-2.2-1.3L10.6 17l-2.2-1.3L6.2 17 4 15.7V3z" />
      <path d="M7 7h6M7 10h6" />
    </svg>
  );
}

export function IconUsers({ size = 17 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...base}>
      <circle cx="7" cy="7" r="2.6" />
      <path d="M2.8 16c.6-2.6 2.2-4 4.2-4s3.6 1.4 4.2 4" />
      <circle cx="14.5" cy="7.5" r="2.1" />
      <path d="M12.8 12.4c1.6.2 3 1.5 3.5 3.6" />
    </svg>
  );
}

export function IconGear({ size = 17 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...base}>
      <circle cx="10" cy="10" r="2.6" />
      <path d="M10 3v2M10 15v2M3 10h2M15 10h2M5 5l1.4 1.4M13.6 13.6L15 15M15 5l-1.4 1.4M6.4 13.6L5 15" />
    </svg>
  );
}

export function IconLogout({ size = 15 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...base}>
      <path d="M8 4H4v12h4M13 10H8M13 10l-2.3-2.3M13 10l-2.3 2.3M13 5l3 5-3 5" />
    </svg>
  );
}

export function IconSearch({ size = 15 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...base}>
      <circle cx="9" cy="9" r="5.5" />
      <path d="M17 17l-3.8-3.8" />
    </svg>
  );
}

export function IconCalendar({ size = 13 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...base}>
      <rect x="3" y="4" width="14" height="13" rx="2" />
      <path d="M3 8h14M7 2v3M13 2v3" />
    </svg>
  );
}

export function IconPlus({ size = 13 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...base} strokeWidth={2}>
      <path d="M10 4v12M4 10h12" />
    </svg>
  );
}

export function IconArrowUp({ size = 12 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...base} strokeWidth={2}>
      <path d="M10 15V5M6 9l4-4 4 4" />
    </svg>
  );
}

export function IconArrowDown({ size = 12 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...base} strokeWidth={2}>
      <path d="M10 5v10M6 11l4 4 4-4" />
    </svg>
  );
}

export function IconCheck({ size = 11 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...base} strokeWidth={2.2}>
      <path d="M4.5 10.5l3.2 3.2L15.5 6" />
    </svg>
  );
}

export function IconAlert({ size = 11 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...base} strokeWidth={2.2}>
      <path d="M10 6.5v4.2M10 13.4h.01" />
      <circle cx="10" cy="10" r="7" />
    </svg>
  );
}

export function IconCross({ size = 11 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" {...base} strokeWidth={2.2}>
      <path d="M6.5 6.5l7 7M13.5 6.5l-7 7" />
    </svg>
  );
}
