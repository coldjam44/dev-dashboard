import { NextResponse } from 'next/server';

export async function GET(req) {
  // Build an absolute redirect URL using forwarded headers so the proxy host is preserved.
  const forwardedHost = req.headers.get('x-forwarded-host') || req.headers.get('host');
  const forwardedProto = req.headers.get('x-forwarded-proto') || (req.headers.get('referer') || '').split(':')[0] || 'https';
  const origin = `${forwardedProto}://${forwardedHost}`;
  try {
    const redirectUrl = new URL('/en/auth/login', origin);
    return NextResponse.redirect(redirectUrl);
  } catch (e) {
    return NextResponse.redirect('https://dev.motorssooq.com/en/auth/login');
  }
}
