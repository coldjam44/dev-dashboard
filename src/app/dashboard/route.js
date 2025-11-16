import { NextResponse } from 'next/server';

export async function GET(req) {
  const forwardedHost = req.headers.get('x-forwarded-host') || req.headers.get('host');
  const forwardedProto = req.headers.get('x-forwarded-proto') || (req.headers.get('referer') || '').split(':')[0] || 'https';
  const origin = `${forwardedProto}://${forwardedHost}`;
  try {
    const redirectUrl = new URL('/en/dashboard/home', origin);
    return NextResponse.redirect(redirectUrl);
  } catch (e) {
    return NextResponse.redirect('https://dev.motorssooq.com/en/dashboard/home');
  }
}
