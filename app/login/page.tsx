'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import { readStoredToken, readStoredUser, writeStoredSession } from '../components/session';

type SetupStatusResponse = {
  initialized: boolean;
  register_allowed: boolean;
  user_count: number;
};

type AuthResponse = {
  token: string;
  user: { id: number; username: string };
  error?: string;
};

function resolveNextPath(next: string | null) {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/login')) {
    return '/dashboard';
  }
  return next;
}

function localizeError(message: string) {
  switch (message) {
    case 'username already exists':
      return 'ชื่อผู้ใช้นี้ถูกใช้งานแล้ว ลองเข้าสู่ระบบแทน';
    case 'invalid username or password':
      return 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
    case 'username must be at least 3 characters':
      return 'ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร';
    case 'password must be at least 6 characters':
      return 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร';
    case 'setup already completed; please sign in':
      return 'ร้านนี้ตั้งค่าบัญชีแรกแล้ว กรุณาเข้าสู่ระบบแทน';
    case 'setup not completed; register the first account':
      return 'ร้านนี้ยังไม่ถูกตั้งค่า กรุณาสร้างบัญชีแรกก่อน';
    default:
      return message || 'ทำรายการไม่สำเร็จ';
  }
}

export default function LoginPage() {
  const searchParams = useSearchParams();
  const nextPath = resolveNextPath(searchParams?.get('next') ?? null);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [setupStatus, setSetupStatus] = useState<SetupStatusResponse | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [tone, setTone] = useState<'error' | 'success'>('error');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const savedToken = readStoredToken();
    if (savedToken && readStoredUser()) {
      window.location.replace(nextPath);
      return;
    }
    setReady(true);
  }, [nextPath]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/setup/status', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: SetupStatusResponse | null) => {
        if (cancelled || !data) return;
        setSetupStatus(data);
        setMode(data.register_allowed ? 'register' : 'login');
      })
      .catch(() => {
        /* backend offline: default to login mode */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedUsername = username.trim();
    if (trimmedUsername.length < 3) {
      setMessage('กรอกชื่อผู้ใช้อย่างน้อย 3 ตัวอักษร');
      setTone('error');
      return;
    }
    if (password.length < 6) {
      setMessage('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
      setTone('error');
      return;
    }

    setSubmitting(true);
    setMessage('');

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmedUsername, password }),
      });
      const data = (await response.json()) as AuthResponse;
      if (!response.ok || !data.token || !data.user) {
        if (mode === 'register' && data.error === 'username already exists') {
          setMode('login');
        }
        throw new Error(localizeError(data.error || `HTTP ${response.status}`));
      }

      writeStoredSession(data.token, data.user);
      setMessage(mode === 'register' ? 'สร้างบัญชีสำเร็จ กำลังพาไปที่แดชบอร์ด...' : 'เข้าสู่ระบบสำเร็จ กำลังพาไปที่แดชบอร์ด...');
      setTone('success');
      window.location.replace(nextPath);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'เข้าสู่ระบบไม่สำเร็จ');
      setTone('error');
    } finally {
      setSubmitting(false);
    }
  }

  if (!ready) {
    return null;
  }

  const isFirstRun = setupStatus?.register_allowed ?? false;

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark" style={{ background: 'linear-gradient(155deg, #35c9ba, #0e7c74)' }}>
            ร
          </div>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>ระบบจัดการร้าน</div>
            <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>Finance Admin</div>
          </div>
        </div>

        <h1 className="auth-title">{isFirstRun ? 'สร้างบัญชีเจ้าของร้านคนแรก' : 'เข้าสู่ระบบ'}</h1>
        <p className="auth-sub">
          {isFirstRun ? 'ตั้งค่าบัญชีแรกของร้านเพื่อเริ่มใช้งานแผงควบคุม' : 'ใช้บัญชีของร้านเพื่อเข้าสู่แผงควบคุม'}
        </p>

        {message ? <div className={`alert ${tone === 'error' ? 'alert-error' : 'alert-success'}`} style={{ marginBottom: 14 }}>{message}</div> : null}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="field">
            <label>ชื่อผู้ใช้</label>
            <input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="owner" autoComplete="username" required />
          </div>
          <div className="field">
            <label>รหัสผ่าน</label>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="อย่างน้อย 6 ตัวอักษร"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={submitting} style={{ justifyContent: 'center' }}>
            {submitting ? 'กำลังทำรายการ...' : isFirstRun ? 'สร้างบัญชี' : 'เข้าสู่ระบบ'}
          </button>
        </form>

        {!isFirstRun ? (
          <p className="note" style={{ marginTop: 16, textAlign: 'center' }}>
            <button type="button" className="btn btn-ghost" style={{ fontSize: 12 }} onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'สร้างบัญชีผู้ใช้เพิ่ม' : 'กลับไปเข้าสู่ระบบ'}
            </button>
          </p>
        ) : null}
      </div>
    </div>
  );
}
