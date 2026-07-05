'use client';

type FrontendDebugDetails = Record<string, string | number | boolean | null | undefined>;

const lastSentAt = new Map<string, number>();

function sanitize(details: FrontendDebugDetails) {
  return Object.fromEntries(
    Object.entries(details).map(([key, value]) => [key, value === undefined ? null : value]),
  );
}

export function logFrontendDebug(event: string, details: FrontendDebugDetails = {}, throttleMs = 750) {
  if (typeof window === 'undefined') {
    return;
  }

  const payload = {
    event,
    pathname: window.location.pathname,
    search: window.location.search,
    href: window.location.href,
    details: sanitize(details),
    timestamp: new Date().toISOString(),
  };

  const dedupeKey = JSON.stringify([event, payload.pathname, payload.search, payload.details]);
  const now = Date.now();
  const previous = lastSentAt.get(dedupeKey) ?? 0;
  if (now-previous < throttleMs) {
    return;
  }
  lastSentAt.set(dedupeKey, now);

  const body = JSON.stringify(payload);
  if (navigator.sendBeacon) {
    const blob = new Blob([body], { type: 'application/json' });
    navigator.sendBeacon('/api/frontend-debug', blob);
    return;
  }

  void fetch('/api/frontend-debug', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body,
    keepalive: true,
    cache: 'no-store',
  }).catch(() => {
    // Ignore debug logging failures.
  });
}
