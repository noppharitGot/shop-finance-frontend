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
    <div className="auth-page">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <div
          className="brand-mark"
          style={{ margin: '0 auto 20px', background: failed ? 'var(--critical-soft)' : 'linear-gradient(155deg, #35c9ba, #0e7c74)', color: failed ? 'var(--critical)' : undefined }}
        >
          LINE
        </div>
        <h1 className="auth-title">{message}</h1>
        <p className="auth-sub">{details}</p>
        {!failed ? (
          <div
            aria-label="loading"
            style={{
              margin: '0 auto 12px',
              width: 28,
              height: 28,
              borderRadius: '50%',
              border: '3px solid var(--border)',
              borderTopColor: 'var(--accent)',
              animation: 'spin 0.8s linear infinite',
            }}
          />
        ) : null}
        <p className="note">ถ้าค้างนานเกินไป ให้เปิดอีกครั้งจาก LINE หรือกดไปหน้า login แทน</p>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
