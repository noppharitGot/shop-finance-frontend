'use client';

import { FormEvent, useEffect, useState } from 'react';

import AppShell from '../components/app-shell';
import AuthRequired from '../components/auth-required';
import StatusChip from '../components/status-chip';
import { clearStoredSessionAndRedirectToLogin, readStoredToken, readStoredUser, SessionUser } from '../components/session';

type LineIdentity = {
  line_user_id: string;
  linked_at: string;
  last_seen_at: string;
  link_source: string;
  line_display_name: string;
};

type LineStatusResponse = {
  linked: boolean;
  line_identity?: LineIdentity | null;
  error?: string;
};

type ChallengeResponse = {
  challenge_code: string;
  expires_at: string;
  line_message: string;
  error?: string;
};

const emptyLinkForm = { lineUserID: '', displayName: '' };

export default function SettingsPage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [status, setStatus] = useState<LineStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creatingChallenge, setCreatingChallenge] = useState(false);
  const [message, setMessage] = useState('');
  const [tone, setTone] = useState<'success' | 'error'>('success');
  const [form, setForm] = useState(emptyLinkForm);
  const [challenge, setChallenge] = useState<ChallengeResponse | null>(null);

  const identity = status?.linked ? status.line_identity ?? null : null;

  useEffect(() => {
    const nextToken = readStoredToken();
    setUser(readStoredUser());
    setToken(nextToken);
    if (!nextToken) {
      setToken('');
      setLoading(false);
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch('/api/auth/line/status', {
          headers: { Authorization: `Bearer ${nextToken}` },
          cache: 'no-store',
        });
        const data = (await response.json()) as LineStatusResponse;
        if (!response.ok) {
          if (response.status === 401) {
            clearStoredSessionAndRedirectToLogin('/settings');
            return;
          }
          throw new Error(data.error || `HTTP ${response.status}`);
        }
        if (cancelled) return;
        setStatus(data);
      } catch (error) {
        if (cancelled) return;
        setMessage(error instanceof Error ? error.message : 'โหลดสถานะ LINE ไม่สำเร็จ');
        setTone('error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  function handleLogout() {
    clearStoredSessionAndRedirectToLogin('/settings');
  }

  async function handleCreateChallenge() {
    if (!token) return;
    setCreatingChallenge(true);
    setMessage('');
    try {
      const response = await fetch('/api/auth/line/challenge', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = (await response.json()) as ChallengeResponse;
      if (!response.ok) {
        if (response.status === 401) {
          clearStoredSessionAndRedirectToLogin('/settings');
          return;
        }
        throw new Error(data.error || `HTTP ${response.status}`);
      }
      setChallenge(data);
      setMessage('สร้างโค้ดผูก LINE แล้ว');
      setTone('success');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'สร้างโค้ดผูก LINE ไม่สำเร็จ');
      setTone('error');
    } finally {
      setCreatingChallenge(false);
    }
  }

  async function handleLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    if (!form.lineUserID.trim()) {
      setMessage('กรุณากรอก LINE user ID');
      setTone('error');
      return;
    }

    setSaving(true);
    setMessage('');
    try {
      const response = await fetch('/api/auth/line/link', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          line_user_id: form.lineUserID.trim(),
          display_name: form.displayName.trim(),
          link_source: 'manual',
        }),
      });
      const data = (await response.json()) as LineStatusResponse;
      if (!response.ok) {
        if (response.status === 401) {
          clearStoredSessionAndRedirectToLogin('/settings');
          return;
        }
        throw new Error(data.error || `HTTP ${response.status}`);
      }
      setStatus(data);
      setMessage('ผูก LINE สำเร็จแล้ว');
      setTone('success');
      setForm(emptyLinkForm);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'ผูก LINE ไม่สำเร็จ');
      setTone('error');
    } finally {
      setSaving(false);
    }
  }

  async function handleUnlink() {
    if (!token || !identity) return;
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch('/api/auth/line/unlink', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ line_user_id: identity.line_user_id }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        if (response.status === 401) {
          clearStoredSessionAndRedirectToLogin('/settings');
          return;
        }
        throw new Error(data.error || `HTTP ${response.status}`);
      }
      setStatus({ linked: false, line_identity: null });
      setMessage('ยกเลิกการผูก LINE แล้ว');
      setTone('success');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'ยกเลิกผูก LINE ไม่สำเร็จ');
      setTone('error');
    } finally {
      setSaving(false);
    }
  }

  if (token === null) return null;
  if (!token) return <AuthRequired />;

  return (
    <AppShell title="ตั้งค่า" subtitle="ข้อมูลร้านและการเชื่อมต่อ LINE OA" user={user} onLogout={handleLogout}>
      {message ? <div className={`alert ${tone === 'error' ? 'alert-error' : 'alert-success'}`}>{message}</div> : null}

      <section className="grid cols-12">
        <div className="card" style={{ gridColumn: 'span 7' }}>
          <div className="card-head"><div><h3>ข้อมูลร้าน</h3><p>ใช้แสดงในรายงานและใบเสร็จ</p></div></div>
          <div className="form-grid">
            <div className="field"><label>ชื่อร้าน</label><input defaultValue="ร้านของฉัน" /></div>
            <div className="field"><label>สาขา</label><input defaultValue="สาขาหลัก" /></div>
            <div className="field"><label>สกุลเงิน</label><input defaultValue="THB (฿)" disabled /></div>
            <div className="field"><label>บัญชีที่ใช้งาน</label><input value={user?.username ?? ''} disabled /></div>
          </div>
          <p className="note" style={{ marginTop: 14 }}>ฟิลด์ข้อมูลร้านยังเป็นตัวอย่าง UI — backend ยังไม่มี endpoint สำหรับบันทึกค่าพวกนี้</p>
        </div>

        <div className="card" style={{ gridColumn: 'span 5' }}>
          <div className="card-head"><div><h3>สถานะ LINE OA</h3><p>ใช้สำหรับ deep link และ SSO</p></div></div>
          {loading ? (
            <p className="note">กำลังโหลดสถานะ...</p>
          ) : identity ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <StatusChip tone="good" label="ผูกบัญชี LINE แล้ว" />
              <div className="note">LINE user ID: {identity.line_user_id}</div>
              <div className="note">ชื่อ LINE: {identity.line_display_name || '-'}</div>
              <div className="note">ผูกเมื่อ: {identity.linked_at || '-'}</div>
              <button type="button" className="btn btn-danger" onClick={handleUnlink} disabled={saving} style={{ alignSelf: 'flex-start', marginTop: 6 }}>
                {saving ? 'กำลังยกเลิก...' : 'ยกเลิกการผูก LINE'}
              </button>
            </div>
          ) : (
            <StatusChip tone="warning" label="ยังไม่ผูก LINE" />
          )}
        </div>
      </section>

      <div className="card">
        <div className="card-head"><div><h3>ผูกบัญชี LINE</h3><p>สร้างโค้ดแล้วส่งข้อความไปที่ LINE OA เพื่อผูกอัตโนมัติ หรือกรอก LINE user ID ตรง ๆ</p></div></div>

        {challenge ? (
          <div className="alert alert-info" style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>โค้ดผูก LINE: {challenge.challenge_code}</div>
            <div style={{ fontSize: 12.5 }}>{challenge.line_message}</div>
            <div className="note" style={{ marginTop: 6 }}>หมดอายุ: {challenge.expires_at}</div>
          </div>
        ) : null}

        <button type="button" className="btn btn-ghost" onClick={handleCreateChallenge} disabled={creatingChallenge} style={{ marginBottom: 18 }}>
          {creatingChallenge ? 'กำลังสร้างโค้ด...' : 'สร้างโค้ดผูก LINE'}
        </button>

        <form onSubmit={handleLink}>
          <div className="form-grid">
            <div className="field">
              <label>LINE user ID</label>
              <input
                value={form.lineUserID}
                onChange={(event) => setForm((current) => ({ ...current, lineUserID: event.target.value }))}
                placeholder="Uxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                autoComplete="off"
              />
            </div>
            <div className="field">
              <label>ชื่อที่แสดง</label>
              <input
                value={form.displayName}
                onChange={(event) => setForm((current) => ({ ...current, displayName: event.target.value }))}
                placeholder="ชื่อใน LINE"
                autoComplete="off"
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving} style={{ marginTop: 14 }}>
            {saving ? 'กำลังบันทึก...' : 'ผูก LINE'}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
