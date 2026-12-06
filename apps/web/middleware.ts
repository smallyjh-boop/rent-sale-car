import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/** 需要登录才能访问的路径前缀 */
const PROTECTED = ['/orders', '/account'];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const needsAuth = PROTECTED.some(p => pathname === p || pathname.startsWith(p + '/'));
  if (!needsAuth) return NextResponse.next();

  // Supabase 将 session 存在 cookie 中
  const hasSession = req.cookies.getAll().some(c =>
    c.name.startsWith('sb-') && c.name.endsWith('-auth-token'),
  );

  if (!hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/orders/:path*', '/account/:path*'],
};
