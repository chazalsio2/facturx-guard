import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserFromRequest, SESSION_COOKIE_NAME } from '@/lib/auth/session';
import { signSessionToken, verifySessionToken } from '@/lib/auth/security';
import { db } from '@/lib/auth/db';

export async function GET(req: NextRequest) {
  const user = getCurrentUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }

  // RGPD Article 20: Portabilité des données
  const url = new URL(req.url);
  if (url.searchParams.get('export') === 'true') {
    const exportedData = db.exportUserData(user.id);
    return NextResponse.json(exportedData || { user });
  }

  const response = NextResponse.json({
    authenticated: true,
    user: {
      id: user.id,
      email: user.email,
      companyName: user.companyName,
      plan: user.plan,
      role: user.role || 'USER',
      siren: user.siren,
      auditsCount: user.auditsCount,
      createdAt: user.createdAt,
    },
  });

  // Re-synchronize JWT session token if user plan was updated in DB
  const rawToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const payload = verifySessionToken(rawToken);
    if (payload && payload.plan !== user.plan) {
      const refreshedToken = signSessionToken({
        userId: user.id,
        email: user.email,
        companyName: user.companyName,
        plan: user.plan,
      });
      response.cookies.set(SESSION_COOKIE_NAME, refreshedToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });
    }
  }

  return response;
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

// RGPD Article 17: Droit à l'effacement ("Droit à l'oubli")
export async function DELETE(req: NextRequest) {
  const user = getCurrentUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié.' }, { status: 401 });
  }

  db.deleteUser(user.id);

  const response = NextResponse.json({
    success: true,
    message: 'Votre compte et l’ensemble de vos données associées ont été définitivement supprimés (Conformité RGPD Art. 17).',
  });

  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  return response;
}
