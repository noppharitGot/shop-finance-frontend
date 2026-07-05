'use client';

import { useEffect, useMemo } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

import { readStoredToken, redirectToLogin } from './session';

type AuthRequiredProps = {
  compact?: boolean;
};

export default function AuthRequired({ compact = false }: AuthRequiredProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const loginHref = useMemo(() => {
    const queryString = searchParams?.toString() ?? '';
    const nextPath = `${pathname}${queryString ? `?${queryString}` : ''}`;
    return pathname && pathname !== '/' ? `/login?next=${encodeURIComponent(nextPath)}` : '/login';
  }, [pathname, searchParams]);

  useEffect(() => {
    if (readStoredToken()) {
      return;
    }
    redirectToLogin(pathname && pathname !== '/' ? `${pathname}${searchParams?.toString() ? `?${searchParams.toString()}` : ''}` : loginHref);
  }, [loginHref, pathname, searchParams]);

  void compact;
  return null;
}
