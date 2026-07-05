import { NextResponse } from 'next/server';

const backendUrl = `${process.env.SHOP_FINANCE_BACKEND_URL ?? 'http://127.0.0.1:8080'}/setup/status`;

export async function GET() {
  try {
    const response = await fetch(backendUrl, {
      cache: 'no-store',
    });

    const text = await response.text();

    return new NextResponse(text, {
      status: response.status,
      headers: {
        'Content-Type': response.headers.get('content-type') ?? 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown backend error';

    return NextResponse.json({ error: `Backend unavailable: ${message}` }, { status: 502 });
  }
}
