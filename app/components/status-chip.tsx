import { ReactElement } from 'react';

import { IconAlert, IconCheck, IconCross } from './icons';

export type StatusTone = 'good' | 'warning' | 'serious' | 'critical';

const icons: Record<StatusTone, ReactElement> = {
  good: <IconCheck />,
  warning: <IconAlert />,
  serious: <IconAlert />,
  critical: <IconCross />,
};

export default function StatusChip({ tone, label }: { tone: StatusTone; label: string }) {
  return (
    <span className={`status ${tone}`}>
      {icons[tone]}
      {label}
    </span>
  );
}
