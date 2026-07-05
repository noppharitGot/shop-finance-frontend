'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useState } from 'react';

import AppShell from '../components/app-shell';
import AuthRequired from '../components/auth-required';
import { logFrontendDebug } from '../components/frontend-debug';
import { clearStoredSessionAndRedirectToLogin, readStoredToken, readStoredUser, SessionUser } from '../components/session';

type LineIdentity = {
  line_user_id: string;
  user_id: number;
  linked_at: string;
  last_seen_at: string;
  revoked_at: string;
  link_source: string;
  line_display_name: string;
  line_picture_url: string;
};

type LineStatusResponse = {
  linked: boolean;
  user: SessionUser;
  line_identity?: LineIdentity | null;
  error?: string;
};

type LineChallengeResponse = {
  challenge_code: string;
  expires_at: string;
  line_message: string;
  target_user: SessionUser;
  error?: string;
};

const emptyLinkForm = {
  lineUserID: '',
  displayName: '',
  pictureURL: '',
  linkSource: 'manual',
};

export default function SettingsPage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [status, setStatus] = useState<LineStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creatingChallenge, setCreatingChallenge] = useState(false);
  const [message, setMessage] = useState('');
  const [tone, setTone] = useState<'success' | 'error' | 'neutral'>('neutral');
  const [form, setForm] = useState(emptyLinkForm);
  const [challenge, setChallenge] = useState<LineChallengeResponse | null>(null);

  const linkedIdentity = status?.linked ? status.line_identity ?? null : null;

  useEffect(() => {
    const savedToken = readStoredToken();
    const savedUser = readStoredUser();
    setToken(savedToken);
    setUser(savedUser);
    if (!savedToken) {
      setToken('');
      setLoading(false);
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        logFrontendDebug('settings_page_status_start', {
          tokenLength: savedToken.length,
        });
        const response = await fetch('/api/auth/line/status', {
          headers: {
            Authorization: `Bearer ${savedToken}`,
          },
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
        if (cancelled) {
          return;
        }
        logFrontendDebug('settings_page_status_ok', {
          linked: Boolean(data.linked),
          lineUserId: data.line_identity?.line_user_id ?? '',
        });
        setStatus(data);
        if (data.line_identity) {
          setForm({
            lineUserID: data.line_identity.line_user_id,
            displayName: data.line_identity.line_display_name ?? '',
            pictureURL: data.line_identity.line_picture_url ?? '',
            linkSource: data.line_identity.link_source ?? 'manual',
          });
        }
      } catch (error) {
        if (cancelled) {
          return;
        }
        const text = error instanceof Error ? error.message : 'โหลดสถานะ LINE ไม่สำเร็จ';
        setMessage(text);
        setTone('error');
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const statusSummary = useMemo(() => {
    if (!linkedIdentity) {
      return 'ยังไม่ผูกบัญชี LINE';
    }

    return `ผูกกับ LINE user ID ${linkedIdentity.line_user_id}`;
  }, [linkedIdentity]);

  function handleLogout() {
    clearStoredSessionAndRedirectToLogin('/settings');
  }

  async function handleLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      return;
    }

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
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          line_user_id: form.lineUserID.trim(),
          display_name: form.displayName.trim(),
          picture_url: form.pictureURL.trim(),
          link_source: form.linkSource.trim() || 'manual',
        }),
      });

      const data = (await response.json()) as LineStatusResponse & { error?: string };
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
      if (data.line_identity) {
        setForm({
          lineUserID: data.line_identity.line_user_id,
          displayName: data.line_identity.line_display_name ?? '',
          pictureURL: data.line_identity.line_picture_url ?? '',
          linkSource: data.line_identity.link_source ?? 'manual',
        });
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'ผูก LINE ไม่สำเร็จ');
      setTone('error');
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateChallenge() {
    if (!token) {
      return;
    }

    setCreatingChallenge(true);
    setMessage('');

    try {
      const response = await fetch('/api/auth/line/challenge', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      const data = (await response.json()) as LineChallengeResponse;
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

  async function handleCopyChallenge() {
    if (!challenge?.line_message) {
      return;
    }

    try {
      await navigator.clipboard.writeText(challenge.line_message);
      setMessage('คัดลอกข้อความสำหรับส่งใน LINE แล้ว');
      setTone('success');
    } catch {
      setMessage('คัดลอกไม่สำเร็จ กรุณาคัดลอกด้วยตนเอง');
      setTone('error');
    }
  }

  async function handleUnlink() {
    if (!token) {
      return;
    }

    const lineUserID = linkedIdentity?.line_user_id ?? form.lineUserID.trim();
    if (!lineUserID) {
      setMessage('ยังไม่มี LINE user ID ให้ยกเลิก');
      setTone('error');
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      const response = await fetch('/api/auth/line/unlink', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          line_user_id: lineUserID,
        }),
      });

      const data = (await response.json()) as { line_user_id?: string; error?: string };
      if (!response.ok) {
        if (response.status === 401) {
          clearStoredSessionAndRedirectToLogin('/settings');
          return;
        }
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      setStatus({
        linked: false,
        user: user ?? { id: 0, username: '' },
        line_identity: null,
      });
      setMessage(`ยกเลิกการผูก LINE แล้ว: ${data.line_user_id ?? lineUserID}`);
      setTone('success');
      setForm((current) => ({
        ...current,
        lineUserID: '',
        displayName: '',
        pictureURL: '',
      }));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'ยกเลิกผูก LINE ไม่สำเร็จ');
      setTone('error');
    } finally {
      setSaving(false);
    }
  }

  if (token === null) {
    return null;
  }

  if (!token) {
    return <AuthRequired />;
  }

  return (
    <AppShell title="ตั้งค่า LINE" subtitle="ผูก/ยกเลิกบัญชี LINE เพื่อใช้ deep link และ SSO" user={user} onLogout={handleLogout}>
      {message ? <div className={`alert alert-${tone === 'error' ? 'danger' : tone === 'success' ? 'success' : 'secondary'}`}>{message}</div> : null}

      <section className="row g-4">
        <div className="col-12 col-xl-5">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <h2 className="h5 mb-3">สถานะปัจจุบัน</h2>
              {loading ? (
                <p className="text-body-secondary mb-0">กำลังโหลดสถานะ LINE...</p>
              ) : linkedIdentity ? (
                <div className="d-grid gap-3">
                  <div className="p-3 rounded-3 bg-success-subtle border border-success-subtle">
                    <strong className="d-block mb-1">ผูกแล้ว</strong>
                    <div className="small text-body-secondary">{statusSummary}</div>
                  </div>
                  <div className="small text-body-secondary">
                    <div><strong>LINE user ID:</strong> {linkedIdentity.line_user_id}</div>
                    <div><strong>ชื่อ LINE:</strong> {linkedIdentity.line_display_name || '-'}</div>
                    <div><strong>แหล่งผูก:</strong> {linkedIdentity.link_source || '-'}</div>
                    <div><strong>ผูกเมื่อ:</strong> {linkedIdentity.linked_at || '-'}</div>
                    <div><strong>เห็นล่าสุด:</strong> {linkedIdentity.last_seen_at || '-'}</div>
                    <div><strong>ถูกยกเลิก:</strong> {linkedIdentity.revoked_at || '-'}</div>
                  </div>
                  <button type="button" className="btn btn-outline-danger" onClick={handleUnlink} disabled={saving}>
                    {saving ? 'กำลังยกเลิก...' : 'ยกเลิกการผูก LINE'}
                  </button>
                </div>
              ) : (
                <div className="d-grid gap-3">
                  <div className="p-3 rounded-3 bg-warning-subtle border border-warning-subtle">
                    <strong className="d-block mb-1">ยังไม่ผูก LINE</strong>
                    <div className="small text-body-secondary">
                      ใช้ฟอร์มด้านล่างเพื่อผูก LINE user ID เข้ากับบัญชีนี้
                    </div>
                  </div>
                  <div className="small text-body-secondary">
                    ถ้าต้องการเข้าแบบเร็วจาก LINE OA แนะนำใช้ลิงก์ `/r/[ticket]` ที่ระบบสร้างให้อัตโนมัติ
                    จากนั้นแลกเป็น session ภายในเว็บ
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-7">
          <div className="card shadow-sm">
            <div className="card-body">
              <h2 className="h5 mb-3">ผูกผ่าน LINE จริง</h2>
              <div className="d-grid gap-3 mb-4">
                <div className="p-3 rounded-3 bg-info-subtle border border-info-subtle">
                  <strong className="d-block mb-1">วิธีที่แนะนำ</strong>
                  <div className="small text-body-secondary">
                    กดสร้างโค้ด จากนั้นส่งข้อความที่แสดงให้ LINE OA ของระบบนี้
                    ระบบจะผูกบัญชีให้โดยอัตโนมัติและใช้ต่อกับ deep link ได้ทันที
                  </div>
                </div>

                {challenge ? (
                  <div className="p-3 rounded-3 border border-success-subtle bg-success-subtle">
                    <div className="small text-body-secondary mb-1">โค้ดผูก LINE</div>
                    <div className="h4 mb-2">{challenge.challenge_code}</div>
                    <div className="small text-body-secondary mb-2">{challenge.line_message}</div>
                    <div className="small text-body-secondary mb-3">หมดอายุ: {challenge.expires_at}</div>
                    <div className="d-flex flex-wrap gap-2">
                      <button type="button" className="btn btn-success" onClick={handleCopyChallenge}>
                        คัดลอกข้อความ
                      </button>
                      <button type="button" className="btn btn-outline-secondary" onClick={handleCreateChallenge} disabled={creatingChallenge}>
                        {creatingChallenge ? 'กำลังสร้างใหม่...' : 'สร้างโค้ดใหม่'}
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className="d-flex flex-wrap gap-2">
                  <button type="button" className="btn btn-primary" onClick={handleCreateChallenge} disabled={creatingChallenge}>
                    {creatingChallenge ? 'กำลังสร้างโค้ด...' : 'สร้างโค้ดผูก LINE'}
                  </button>
                  <Link className="btn btn-outline-primary" href="/auth/line/start">
                    ดูข้อมูล flow SSO
                  </Link>
                </div>
              </div>

              <hr className="my-4" />

              <h3 className="h6 mb-3">ผูกบัญชีด้วย LINE user ID โดยตรง</h3>
              <form className="row g-3" onSubmit={handleLink}>
                <div className="col-12">
                  <label className="form-label">LINE user ID</label>
                  <input
                    className="form-control"
                    value={form.lineUserID}
                    onChange={(event) => setForm((current) => ({ ...current, lineUserID: event.target.value }))}
                    placeholder="Uxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                    autoComplete="off"
                  />
                  <div className="form-text">ช่องนี้ใช้ผูกบัญชีที่รู้ user ID แล้ว หรือใช้ทดสอบ flow ใหม่</div>
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label">ชื่อที่แสดง</label>
                  <input
                    className="form-control"
                    value={form.displayName}
                    onChange={(event) => setForm((current) => ({ ...current, displayName: event.target.value }))}
                    placeholder="ชื่อใน LINE"
                    autoComplete="off"
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label">Picture URL</label>
                  <input
                    className="form-control"
                    value={form.pictureURL}
                    onChange={(event) => setForm((current) => ({ ...current, pictureURL: event.target.value }))}
                    placeholder="https://..."
                    autoComplete="off"
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label">แหล่งผูก</label>
                  <input
                    className="form-control"
                    value={form.linkSource}
                    onChange={(event) => setForm((current) => ({ ...current, linkSource: event.target.value }))}
                    placeholder="manual / line_sso / admin"
                    autoComplete="off"
                  />
                </div>
                <div className="col-12 d-flex flex-wrap gap-2">
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'กำลังบันทึก...' : 'ผูก LINE'}
                  </button>
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setForm(emptyLinkForm)} disabled={saving}>
                    ล้างฟอร์ม
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
