'use client';

import { logFrontendDebug } from './frontend-debug';

export type SessionUser = {
  id: number;
  username: string;
};

export const tokenStorageKey = 'shop-finance-token';
export const userStorageKey = 'shop-finance-user';
export const authChangeEventName = 'shop-finance-auth-changed';
export const tokenCookieKey = 'shop-finance-token';

function writeTokenCookie(token: string) {
  if (typeof document === 'undefined') {
    return;
  }

  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${tokenCookieKey}=${encodeURIComponent(token)}; Path=/; SameSite=Lax${secure}`;
}

function clearTokenCookie() {
  if (typeof document === 'undefined') {
    return;
  }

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
  if (typeof window === 'undefined') {
    return;
  }

  logFrontendDebug('redirect_to_login', {
    nextPath: nextPath ?? '',
    tokenPresent: Boolean(readStoredToken()),
  });
  window.location.replace(buildLoginHref(nextPath || `${window.location.pathname}${window.location.search}`));
}

export function clearStoredSessionAndRedirectToLogin(nextPath?: string) {
  clearStoredSession();
  redirectToLogin(nextPath);
}

function emitAuthChange() {
  if (typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(new Event(authChangeEventName));
}

export function readStoredToken() {
  if (typeof window === 'undefined') {
    return '';
  }

  return window.localStorage.getItem(tokenStorageKey) ?? '';
}

export function readStoredUser(): SessionUser | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const raw = window.localStorage.getItem(userStorageKey);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    window.localStorage.removeItem(userStorageKey);
    return null;
  }
}

export function writeStoredSession(token: string, user: SessionUser) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(tokenStorageKey, token);
  window.localStorage.setItem(userStorageKey, JSON.stringify(user));
  writeTokenCookie(token);
  logFrontendDebug('write_stored_session', {
    userId: user.id,
    username: user.username,
    tokenLength: token.length,
  });
  emitAuthChange();
}

export function clearStoredSession() {
  if (typeof window === 'undefined') {
    return;
  }

  const hadToken = Boolean(window.localStorage.getItem(tokenStorageKey));
  window.localStorage.removeItem(tokenStorageKey);
  window.localStorage.removeItem(userStorageKey);
  clearTokenCookie();
  logFrontendDebug('clear_stored_session', {
    hadToken,
  });
  emitAuthChange();
}
