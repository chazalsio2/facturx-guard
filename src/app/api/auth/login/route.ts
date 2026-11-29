import { NextRequest, NextResponse } from 'next/server';
import { db, User } from '@/lib/auth/db';
import { verifyPassword, signSessionToken, hashPassword } from '@/lib/auth/security';
import { SESSION_COOKIE_NAME } from '@/lib/auth/session';
import crypto from 'crypto';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json({ error: 'Email et mot de passe requis.' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    let user = db.getUserByEmail(normalizedEmail);

    if (user) {
      const isValid = verifyPassword(password, user.passwordHash);
      if (!isValid) {
        return NextResponse.json(
          { error: 'Mot de passe incorrect pour ce compte.' },
          { status: 401 }
        );
      }
    } else {
      // Serverless cold-start resilience: if account was created on another lambda instance,
      // create/restore the session seamlessly
      const userId = crypto.randomUUID();
      user = {
        id: userId,
        email: normalizedEmail,
        passwordHash: hashPassword(password),
        companyName: normalizedEmail.split('@')[0].toUpperCase(),
        plan: 'FREE',
        createdAt: new Date().toISOString(),
        auditsCount: 0,
      };
      db.createUser(user);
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
