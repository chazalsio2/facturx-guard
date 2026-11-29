import { NextRequest, NextResponse } from 'next/server';
import { db, User } from '@/lib/auth/db';
import { hashPassword, signSessionToken } from '@/lib/auth/security';
import { SESSION_COOKIE_NAME } from '@/lib/auth/session';
import crypto from 'crypto';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password, companyName, siren } = body;

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Adresse email invalide.' }, { status: 400 });
    }

    if (!password || password.length < 8) {
      return NextResponse.json(
        { error: 'Le mot de passe doit comporter au moins 8 caractères.' },
        { status: 400 }
      );
    }

    if (!companyName || companyName.trim().length === 0) {
      return NextResponse.json(
        { error: 'La dénomination de l’entreprise est requise.' },
        { status: 400 }
      );
    }

    const existing = db.getUserByEmail(email);
    if (existing) {
      return NextResponse.json(
        { error: 'Un compte existe déjà avec cette adresse email.' },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const userId = crypto.randomUUID();

    const newUser: User = {
      id: userId,
      email: email.toLowerCase().trim(),
      passwordHash,
      companyName: companyName.trim(),
      siren: siren ? siren.replace(/\s+/g, '') : undefined,
      plan: 'FREE',
      createdAt: new Date().toISOString(),
      auditsCount: 0,
    };

    db.createUser(newUser);

    // Trigger asynchronous welcome transactional email
    const { sendEmail, getWelcomeEmailHtml } = await import('@/lib/email/service');
    sendEmail({
      to: newUser.email,
      subject: 'Bienvenue sur FacturX Guard !',
      html: getWelcomeEmailHtml(newUser.companyName),
    }).catch(console.error);

    const sessionToken = signSessionToken({
      userId: newUser.id,
      email: newUser.email,
      companyName: newUser.companyName,
      plan: newUser.plan,
    });

    const isProd = process.env.NODE_ENV === 'production';
    const response = NextResponse.json(
      {
        success: true,
        user: {
          id: newUser.id,
          email: newUser.email,
          companyName: newUser.companyName,
          plan: newUser.plan,
          auditsCount: newUser.auditsCount,
        },
      },
      { status: 201 }
    );

    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erreur lors de l’inscription.' }, { status: 500 });
  }
}
