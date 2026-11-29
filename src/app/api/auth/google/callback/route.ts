import { NextRequest, NextResponse } from 'next/server';
import { db, User } from '@/lib/auth/db';
import { signSessionToken } from '@/lib/auth/security';
import { SESSION_COOKIE_NAME } from '@/lib/auth/session';
import crypto from 'crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'facturx-guard.vercel.app';
  const proto = req.headers.get('x-forwarded-proto') || 'https';
  const baseUrl = `${proto}://${host}`;

  if (error || !code) {
    return NextResponse.redirect(`${baseUrl}/auth/login?error=${encodeURIComponent(error || 'Connexion annulée.')}`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${baseUrl}/auth/login?error=Google_OAuth_Non_Configure`);
  }

  try {
    const redirectUri = `${baseUrl}/api/auth/google/callback`;

    // 1. Exchange code for access token
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || 'Échec de la récupération du token Google');
    }

    // 2. Fetch user profile from Google
    const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    const googleUser = await userRes.json();
    if (!googleUser.email) {
      throw new Error('Email introuvable sur le compte Google');
    }

    const email = googleUser.email.toLowerCase().trim();
    let user = db.getUserByEmail(email);

    if (!user) {
      user = {
        id: crypto.randomUUID(),
        email,
        passwordHash: `google_oauth_${crypto.randomBytes(16).toString('hex')}`,
        companyName: googleUser.name || email.split('@')[0].toUpperCase(),
        plan: 'FREE',
        createdAt: new Date().toISOString(),
        auditsCount: 0,
      };
      db.createUser(user);
    }

    // 3. Set cookie and redirect to dashboard
    const sessionToken = signSessionToken({
      userId: user.id,
      email: user.email,
      companyName: user.companyName,
      plan: user.plan,
    });

    const isProd = process.env.NODE_ENV === 'production';
    const response = NextResponse.redirect(`${baseUrl}/dashboard`);
    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    });

    return response;
  } catch (err: any) {
    return NextResponse.redirect(`${baseUrl}/auth/login?error=${encodeURIComponent(err.message || 'Erreur authentification')}`);
  }
}
