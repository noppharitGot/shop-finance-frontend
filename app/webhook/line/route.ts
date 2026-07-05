import { NextRequest, NextResponse } from 'next/server';

const lineWebhookUrl = process.env.LINE_RECEIPT_WEBHOOK_URL ?? 'http://line-webhook:8090/webhook/line';

async function proxy(request: NextRequest) {
  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (key.toLowerCase() !== 'host') {
      headers.set(key, value);
    }
  });

  try {
    const response = await fetch(lineWebhookUrl, {
      method: request.method,
      headers,
      body: await request.arrayBuffer(),
      cache: 'no-store',
      redirect: 'manual',
    });

    const body = await response.arrayBuffer();
    return new NextResponse(body, {
      status: response.status,
      headers: {
        'Content-Type': response.headers.get('content-type') ?? 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown webhook proxy error';
    return NextResponse.json({ error: `Webhook unavailable: ${message}` }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  return proxy(request);
}

export async function GET() {
  return NextResponse.json(
    {
      status: 'ready',
      route: '/webhook/line',
      target: 'line-webhook',
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}
