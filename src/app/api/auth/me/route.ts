import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserFromRequest, SESSION_COOKIE_NAME } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  const user = getCurrentUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      id: user.id,
      email: user.email,
      companyName: user.companyName,
      plan: user.plan,
      siren: user.siren,
      auditsCount: user.auditsCount,
      createdAt: user.createdAt,
    },
  });
}

export async function POST(req: NextRequest) {
  // Logout
  const response = NextResponse.json({ success: true, message: 'Déconnecté' });
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}
