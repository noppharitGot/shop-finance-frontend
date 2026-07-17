'use client';

import { useEffect } from 'react';

import { readStoredToken } from './components/session';

export default function RootPage() {
  useEffect(() => {
    window.location.replace(readStoredToken() ? '/dashboard' : '/login');
  }, []);

  return null;
}
