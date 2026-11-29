import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/auth/db';
import { verifyPassword, signSessionToken } from '@/lib/auth/security';
import { SESSION_COOKIE_NAME } from '@/lib/auth/session';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json({ error: 'Email et mot de passe requis.' }, { status: 400 });
    }

    const user = db.getUserByEmail(email);
    if (!user) {
      return NextResponse.json(
        { error: 'Identifiants invalides (aucun compte trouvé).' },
        { status: 401 }
      );
    }

    const isValid = verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { error: 'Identifiants invalides (mot de passe incorrect).' },
        { status: 401 }
      );
    }

    const sessionToken = signSessionToken({
      userId: user.id,
      email: user.email,
      companyName: user.companyName,
      plan: user.plan,
    });

    const isProd = process.env.NODE_ENV === 'production';
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        companyName: user.companyName,
        plan: user.plan,
        auditsCount: user.auditsCount,
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erreur lors de la connexion.' }, { status: 500 });
  }
}
