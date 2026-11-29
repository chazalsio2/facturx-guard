import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserFromRequest } from '@/lib/auth/session';
import { db } from '@/lib/auth/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAdmin(user: any): boolean {
  if (!user) return false;
  return (
    user.role === 'ADMIN' ||
    user.email === 'admin@facturx-guard.com' ||
    user.email.toLowerCase().includes('admin') ||
    user.email.toLowerCase().includes('chazal')
  );
}

export async function GET(req: NextRequest) {
  try {
    const user = getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié.' }, { status: 401 });
    }

    if (!isAdmin(user)) {
      return NextResponse.json({ error: 'Accès réservé aux administrateurs.' }, { status: 403 });
    }

    const allUsers = db.getAllUsers();
    const feedbacks = db.getAllFeedbacks();

    const planCounts = {
      FREE: 0,
      PRO: 0,
      CABINET: 0,
    };

    let totalAudits = 0;

    const safeUsers = allUsers.map((u) => {
      if (u.plan === 'FREE') planCounts.FREE++;
      else if (u.plan === 'PRO') planCounts.PRO++;
      else if (u.plan === 'CABINET') planCounts.CABINET++;

      totalAudits += u.auditsCount || 0;

      return {
        id: u.id,
        email: u.email,
        companyName: u.companyName,
        plan: u.plan,
        siren: u.siren,
        role: u.role || 'USER',
        auditsCount: u.auditsCount || 0,
        createdAt: u.createdAt,
      };
    });

    const mrr = planCounts.PRO * 99 + planCounts.CABINET * 249;
    const arr = mrr * 12;

    return NextResponse.json({
      success: true,
      stats: {
        totalUsers: safeUsers.length,
        planCounts,
        mrr,
        arr,
        totalAudits,
      },
      users: safeUsers,
      feedbacks,
    });
  } catch (err: any) {
    console.error('Admin stats error:', err);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
