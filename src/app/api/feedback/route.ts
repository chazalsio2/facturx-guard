import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserFromRequest } from '@/lib/auth/session';
import { db, FeedbackRecord } from '@/lib/auth/db';
import crypto from 'crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const user = getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié.' }, { status: 401 });
    }

    const all = db.getAllFeedbacks();
    // Admin sees all feedbacks, regular users see only theirs
    const isAdmin =
      user.role === 'ADMIN' ||
      user.email === 'admin@facturx-guard.com' ||
      user.email.toLowerCase().includes('admin') ||
      user.email.toLowerCase().includes('chazal');

    const feedbacks = isAdmin ? all : all.filter((f) => f.userId === user.id);
    return NextResponse.json({ success: true, feedbacks });
  } catch (e: any) {
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié.' }, { status: 401 });
    }

    const body = await req.json();
    const { title, category = 'FEATURE', message } = body;

    if (!title || !message) {
      return NextResponse.json(
        { error: 'Veuillez renseigner un titre et une description pour votre suggestion.' },
        { status: 400 }
      );
    }

    const normalizedCategory: FeedbackRecord['category'] =
      category === 'IMPROVEMENT' || category === 'AMELIORATION'
        ? 'AMELIORATION'
        : category === 'BUG'
        ? 'BUG'
        : category === 'OTHER' || category === 'AUTRE'
        ? 'AUTRE'
        : 'FEATURE';

    const feedback: FeedbackRecord = {
      id: `fb-${crypto.randomUUID()}`,
      userId: user.id,
      userEmail: user.email,
      companyName: user.companyName,
      title: title.trim(),
      category: normalizedCategory,
      message: message.trim(),
      status: 'NOUVEAU',
      createdAt: new Date().toISOString(),
    };

    db.createFeedback(feedback);

    return NextResponse.json({
      success: true,
      message: 'Merci ! Votre suggestion a bien été transmise à notre équipe produit.',
      feedback,
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
