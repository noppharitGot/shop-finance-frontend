'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';

import { logFrontendDebug } from '../../components/frontend-debug';
import { buildLoginHref, writeStoredSession } from '../../components/session';

type ExchangeUser = {
  id: number;
  username: string;
};

type ExchangeResponse = {
  token?: string;
  user?: ExchangeUser;
  next?: string;
  linked?: boolean;
  auto_linked?: boolean;
  needs_link?: boolean;
  error?: string;
  line_user_id?: string;
};

function sanitizeNextPath(next: string | null) {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/login')) {
    return '/receipts';
  }

  return next;
}

export default function LineTicketExchangePage() {
  const router = useRouter();
  const params = useParams<{ ticket?: string | string[] }>();
  const searchParams = useSearchParams();
  const [message, setMessage] = useState('กำลังเชื่อมต่อสิทธิ์ LINE ให้คุณ...');
  const [details, setDetails] = useState('รอสักครู่ ระบบกำลังตรวจสอบลิงก์นี้');
  const [failed, setFailed] = useState(false);

  const ticket = useMemo(() => {
    const raw = params?.ticket;
    return Array.isArray(raw) ? raw[0] ?? '' : raw ?? '';
  }, [params?.ticket]);

  const nextPath = useMemo(() => sanitizeNextPath(searchParams?.get('next') ?? null), [searchParams]);

  useEffect(() => {
    logFrontendDebug('line_ticket_page_bootstrap', {
      ticketPresent: Boolean(ticket),
      ticketLength: ticket.length,
      nextPath,
    });
  }, [nextPath, ticket]);

  useEffect(() => {
    if (!ticket) {
      setMessage('ลิงก์นี้ไม่สมบูรณ์');
      setDetails('กลับไปหน้า login แล้วลองเปิดลิงก์จาก LINE ใหม่อีกครั้ง');
      setFailed(true);
      router.replace(buildLoginHref(nextPath));
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        logFrontendDebug('line_ticket_exchange_start', {
          ticketLength: ticket.length,
          nextPath,
        });

        const response = await fetch('/api/auth/line/exchange', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ticket,
            next: nextPath,
          }),
          cache: 'no-store',
        });

        const data = (await response.json()) as ExchangeResponse;

        if (!response.ok || !data.token || !data.user) {
          logFrontendDebug('line_ticket_exchange_failed', {
            ticketLength: ticket.length,
            nextPath,
            status: response.status,
            error: data.error ?? '',
            needsLink: Boolean(data.needs_link),
            lineUserId: data.line_user_id ?? '',
          });
          if (!cancelled) {
            setFailed(true);
            if (data.needs_link) {
              setMessage('ต้องล็อกอินก่อนเพื่อผูกบัญชี LINE');
              setDetails('ระบบยังไม่รู้ว่าควรจับ LINE นี้เข้ากับบัญชีไหน ให้เข้าสู่ระบบก่อนแล้วค่อยลองใหม่');
            } else {
              setMessage('เปิดลิงก์นี้ไม่สำเร็จ');
              setDetails(data.error ?? 'ระบบไม่สามารถแลก ticket เป็น session ได้');
            }
            router.replace(buildLoginHref(nextPath));
          }
          return;
        }

        if (cancelled) {
          return;
        }

        writeStoredSession(data.token, data.user);
        logFrontendDebug('line_ticket_exchange_ok', {
          ticketLength: ticket.length,
          nextPath: data.next ?? nextPath,
          userId: data.user.id,
          username: data.user.username,
          linked: Boolean(data.linked),
          autoLinked: Boolean(data.auto_linked),
        });
        setMessage('เชื่อมต่อสำเร็จ');
        setDetails(`กำลังพาไปหน้า ${data.next ?? nextPath}...`);
        router.replace(data.next ?? nextPath);
      } catch (error) {
        if (cancelled) {
          return;
        }

        const errorMessage = error instanceof Error ? error.message : 'unknown error';
        logFrontendDebug('line_ticket_exchange_exception', {
          ticketLength: ticket.length,
          nextPath,
          error: errorMessage,
        });
        setFailed(true);
        setMessage('เปิดลิงก์ LINE ไม่สำเร็จ');
        setDetails('กลับไปหน้า login แล้วลองใหม่ได้เลย');
        router.replace(buildLoginHref(nextPath));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [nextPath, router, ticket]);

  return (
    <main className="min-vh-100 d-flex align-items-center justify-content-center px-3 py-5 bg-body-tertiary">
      <section className="card border-0 shadow-lg" style={{ maxWidth: 520, width: '100%' }}>
        <div className="card-body p-4 p-md-5 text-center">
          <div className="mx-auto mb-4 d-flex align-items-center justify-content-center rounded-circle bg-primary-subtle text-primary" style={{ width: 72, height: 72 }}>
            <span style={{ fontSize: 30, lineHeight: 1 }}>LINE</span>
          </div>
          <h1 className="h4 fw-bold mb-2">{message}</h1>
          <p className="text-secondary mb-4">{details}</p>
          <div className="d-flex justify-content-center mb-3">
            <div className={`spinner-border ${failed ? 'text-danger' : 'text-primary'}`} role="status" aria-label="loading">
              <span className="visually-hidden">Loading</span>
            </div>
          </div>
          <div className="small text-secondary">
            ถ้าค้างนานเกินไป ให้เปิดอีกครั้งจาก LINE หรือกดไปหน้า login แทน
          </div>
        </div>
      </section>
    </main>
  );
}
