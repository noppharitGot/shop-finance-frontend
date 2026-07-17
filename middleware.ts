import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

const tokenCookieKey = 'shop-finance-admin-token';
const protectedPrefixes = ['/dashboard', '/transactions', '/reports', '/receipts', '/team', '/settings'];

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isProtectedRoute = protectedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  if (!isProtectedRoute) {
    return NextResponse.next();
  }

  const token = request.cookies.get(tokenCookieKey)?.value?.trim();
  if (token) {
    return NextResponse.next();
  }

  const loginUrl = new URL('/login', request.url);
  const nextPath = `${pathname}${search}`;
  if (nextPath && nextPath !== '/') {
    loginUrl.searchParams.set('next', nextPath);
  }

  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ['/dashboard/:path*', '/transactions/:path*', '/reports/:path*', '/receipts/:path*', '/team/:path*', '/settings/:path*'],
};
