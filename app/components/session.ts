'use client';

export type SessionUser = {
  id: number;
  username: string;
};

const tokenStorageKey = 'shop-finance-admin-token';
const userStorageKey = 'shop-finance-admin-user';
const authChangeEventName = 'shop-finance-admin-auth-changed';
const tokenCookieKey = 'shop-finance-admin-token';

function writeTokenCookie(token: string) {
  if (typeof document === 'undefined') return;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${tokenCookieKey}=${encodeURIComponent(token)}; Path=/; SameSite=Lax${secure}`;
}

function clearTokenCookie() {
  if (typeof document === 'undefined') return;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${tokenCookieKey}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
}

export function buildLoginHref(nextPath?: string) {
  const normalized = (nextPath ?? '').trim();
  if (!normalized || normalized === '/' || normalized.startsWith('/login')) {
    return '/login';
  }
  return `/login?next=${encodeURIComponent(normalized)}`;
}

export function redirectToLogin(nextPath?: string) {
  if (typeof window === 'undefined') return;
  window.location.replace(buildLoginHref(nextPath || `${window.location.pathname}${window.location.search}`));
}

export function readStoredToken() {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(tokenStorageKey) ?? '';
}

export function readStoredUser(): SessionUser | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(userStorageKey);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    window.localStorage.removeItem(userStorageKey);
    return null;
  }
}

function emitAuthChange() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(authChangeEventName));
}

export function writeStoredSession(token: string, user: SessionUser) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(tokenStorageKey, token);
  window.localStorage.setItem(userStorageKey, JSON.stringify(user));
  writeTokenCookie(token);
  emitAuthChange();
}

export function clearStoredSession() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(tokenStorageKey);
  window.localStorage.removeItem(userStorageKey);
  clearTokenCookie();
  emitAuthChange();
}

export function clearStoredSessionAndRedirectToLogin(nextPath?: string) {
  clearStoredSession();
  redirectToLogin(nextPath);
}
