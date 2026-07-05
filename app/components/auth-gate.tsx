'use client';

import type { ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

import { logFrontendDebug } from './frontend-debug';
import { authChangeEventName, buildLoginHref, readStoredToken, redirectToLogin } from './session';

type AuthGateProps = {
  children: ReactNode;
};

export default function AuthGate({ children }: AuthGateProps) {
  const router = useRouter();
  const pathname = usePathname();
  const currentPathname = pathname ?? '';
  const isPublicRoute = useMemo(
    () => currentPathname === '/' || currentPathname === '/login' || currentPathname === '/r' || currentPathname.startsWith('/r/'),
    [currentPathname],
  );
  const [checked, setChecked] = useState(isPublicRoute);
  const [authorized, setAuthorized] = useState(isPublicRoute);
  const [loginHref, setLoginHref] = useState('/login');
  const fallbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    logFrontendDebug('auth_gate_effect', {
      isPublicRoute,
      pathname: currentPathname,
    });

    if (isPublicRoute) {
      setChecked(true);
      setAuthorized(true);
      if (fallbackTimerRef.current) {
        window.clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
      return;
    }

    function syncSessionState() {
      const hasToken = Boolean(readStoredToken());
      logFrontendDebug('auth_gate_sync_session_state', {
        hasToken,
        pathname: window.location.pathname,
      });
      setChecked(true);
      setAuthorized(hasToken);

      if (!hasToken) {
        const nextLoginHref = buildLoginHref(`${window.location.pathname}${window.location.search}`);
        setLoginHref(nextLoginHref);
        logFrontendDebug('auth_gate_router_replace_login', {
          nextLoginHref,
        });
        router.replace(nextLoginHref);

        if (fallbackTimerRef.current) {
          window.clearTimeout(fallbackTimerRef.current);
        }

        fallbackTimerRef.current = window.setTimeout(() => {
          if (window.location.pathname !== '/login') {
            logFrontendDebug('auth_gate_fallback_redirect', {
              nextLoginHref,
              currentPath: `${window.location.pathname}${window.location.search}`,
            });
            redirectToLogin(`${window.location.pathname}${window.location.search}`);
          }
        }, 250);
      }
    }

    syncSessionState();
    window.addEventListener('storage', syncSessionState);
    window.addEventListener(authChangeEventName, syncSessionState);

    return () => {
      if (fallbackTimerRef.current) {
        window.clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
      window.removeEventListener('storage', syncSessionState);
      window.removeEventListener(authChangeEventName, syncSessionState);
    };
  }, [currentPathname, isPublicRoute, router]);

  if (isPublicRoute) {
    return <>{children}</>;
  }

  if (!checked || !authorized) {
    void loginHref;
    return null;
  }

  return <>{children}</>;
}
