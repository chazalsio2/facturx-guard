import { NextRequest, NextResponse } from 'next/server';
import { db, User } from '@/lib/auth/db';
import { signSessionToken } from '@/lib/auth/security';
import { SESSION_COOKIE_NAME } from '@/lib/auth/session';
import { sendEmail, getWelcomeEmailHtml } from '@/lib/email/service';
import crypto from 'crypto';

export const runtime = 'nodejs';

/**
 * Google OAuth Callback & One-Click Google Login
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, name, googleId } = body;

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Email Google manquant.' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    let user = db.getUserByEmail(normalizedEmail);

    if (!user) {
      // Auto-provision Google-authenticated enterprise user
      const userId = crypto.randomUUID();
      user = {
        id: userId,
        email: normalizedEmail,
        passwordHash: `google_oauth_${crypto.randomBytes(16).toString('hex')}`,
        companyName: name || normalizedEmail.split('@')[0].toUpperCase(),
        plan: 'FREE',
        createdAt: new Date().toISOString(),
        auditsCount: 0,
      };

      db.createUser(user);

      // Trigger automatic welcome email
      sendEmail({
        to: user.email,
        subject: 'Bienvenue sur FacturX Guard !',
        html: getWelcomeEmailHtml(user.companyName),
      }).catch(console.error);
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
    console.error('Google OAuth error:', err);
    return NextResponse.json({ error: err.message || 'Erreur lors de la connexion Google.' }, { status: 500 });
  }
}
