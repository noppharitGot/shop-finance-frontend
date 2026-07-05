import { NextRequest, NextResponse } from 'next/server';

type FrontendDebugPayload = {
  event?: string;
  pathname?: string;
  search?: string;
  href?: string;
  timestamp?: string;
  details?: Record<string, unknown>;
};

function requestClientIP(request: NextRequest) {
  for (const header of ['cf-connecting-ip', 'x-forwarded-for', 'x-real-ip']) {
    const value = request.headers.get(header)?.trim();
    if (!value) {
      continue;
    }
    if (header === 'x-forwarded-for') {
      return value.split(',')[0]?.trim() || value;
    }
    return value;
  }
  return '';
}

export async function POST(request: NextRequest) {
  let payload: FrontendDebugPayload = {};

  try {
    payload = (await request.json()) as FrontendDebugPayload;
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid json' }, { status: 400 });
  }

  const event = String(payload.event || 'unknown');
  const pathname = String(payload.pathname || '');
  const search = String(payload.search || '');
  const href = String(payload.href || '');
  const timestamp = String(payload.timestamp || '');
  const details = payload.details ?? {};
  const ip = requestClientIP(request);
  const ua = request.headers.get('user-agent')?.trim() || '';

  console.log(
    `frontend debug event=${JSON.stringify(event)} path=${JSON.stringify(`${pathname}${search}`)} href=${JSON.stringify(href)} ip=${ip} ua=${JSON.stringify(ua)} ts=${JSON.stringify(timestamp)} details=${JSON.stringify(details)}`,
  );

  return NextResponse.json({ ok: true }, { status: 200 });
}
