'use client';

type DateTimeStackProps = {
  value?: string;
  className?: string;
  dateClassName?: string;
  timeClassName?: string;
  emptyText?: string;
};

const DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Bangkok',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const TIME_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Bangkok',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

function parseDate(value?: string) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

export function formatDateOnly(value?: string, emptyText = '-') {
  const date = parseDate(value);
  return date ? DATE_FORMATTER.format(date) : emptyText;
}

export function formatDateTimeInline(value?: string, emptyText = '-') {
  const date = parseDate(value);
  return date ? `${DATE_FORMATTER.format(date)} ${TIME_FORMATTER.format(date)}` : emptyText;
}

export function DateTimeStack({
  value,
  className,
  dateClassName,
  timeClassName,
  emptyText = '-',
}: DateTimeStackProps) {
  const date = parseDate(value);
  if (!date) {
    return <span className={className}>{emptyText}</span>;
  }

  return (
    <span className={className}>
      <span className={dateClassName}>{DATE_FORMATTER.format(date)}</span>
      <br />
      <strong className={timeClassName}>{TIME_FORMATTER.format(date)}</strong>
    </span>
  );
}
