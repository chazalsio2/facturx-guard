import { NextRequest, NextResponse } from 'next/server';
import { db, User } from '@/lib/auth/db';
import { signSessionToken } from '@/lib/auth/security';
import { SESSION_COOKIE_NAME } from '@/lib/auth/session';
import { sendEmail, getWelcomeEmailHtml } from '@/lib/email/service';
import crypto from 'crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/auth/google
 * If GOOGLE_CLIENT_ID is set, redirects to Google's official OAuth 2.0 consent page.
 * Otherwise, returns json informing that credentials are needed.
 */
export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    // If not configured, redirect back to login with a query param
    return NextResponse.redirect(new URL('/auth/login?google_unconfigured=true', req.url));
  }

  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'facturx-guard.vercel.app';
  const proto = req.headers.get('x-forwarded-proto') || 'https';
  const redirectUri = `${proto}://${host}/api/auth/google/callback`;

  const state = crypto.randomBytes(16).toString('hex');
  const googleAuthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  googleAuthUrl.searchParams.set('client_id', clientId);
  googleAuthUrl.searchParams.set('redirect_uri', redirectUri);
  googleAuthUrl.searchParams.set('response_type', 'code');
  googleAuthUrl.searchParams.set('scope', 'openid email profile');
  googleAuthUrl.searchParams.set('prompt', 'select_account');
  googleAuthUrl.searchParams.set('state', state);

  return NextResponse.redirect(googleAuthUrl.toString());
}

/**
 * POST /api/auth/google
 * Direct one-click login for simulated/Workspace logins
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, name } = body;

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Email Google manquant.' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    let user = db.getUserByEmail(normalizedEmail);

    if (!user) {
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
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    });

    return response;
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erreur Google Auth.' }, { status: 500 });
  }
}
