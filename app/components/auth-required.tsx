'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

import { readStoredToken, redirectToLogin } from './session';

export default function AuthRequired() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (readStoredToken()) return;
    const query = searchParams?.toString() ?? '';
    redirectToLogin(pathname && pathname !== '/' ? `${pathname}${query ? `?${query}` : ''}` : '/login');
  }, [pathname, searchParams]);

  return null;
}
