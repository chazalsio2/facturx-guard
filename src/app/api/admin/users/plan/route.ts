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

export async function POST(req: NextRequest) {
  try {
    const user = getCurrentUserFromRequest(req);
    if (!user || !isAdmin(user)) {
      return NextResponse.json({ error: 'Accès administrateur requis.' }, { status: 403 });
    }

    const body = await req.json();
    const { userId, plan } = body;

    if (!userId || !['FREE', 'PRO', 'CABINET'].includes(plan)) {
      return NextResponse.json({ error: 'Paramètres userId ou plan invalides.' }, { status: 400 });
    }

    const updated = db.updateUserPlan(userId, plan);
    if (!updated) {
      return NextResponse.json({ error: 'Utilisateur introuvable.' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `Forfait de ${updated.companyName} mis à jour vers ${plan}.`,
      user: {
        id: updated.id,
        email: updated.email,
        companyName: updated.companyName,
        plan: updated.plan,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
