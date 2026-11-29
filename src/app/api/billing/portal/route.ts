import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserFromRequest } from '@/lib/auth/session';
import { stripe } from '@/lib/stripe/client';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const user = getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!stripe || !process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json(
        { error: 'Stripe n’est pas encore configuré avec une clé de production.' },
        { status: 400 }
      );
    }

    if (!user.stripeCustomerId) {
      return NextResponse.json(
        { error: 'Aucun identifiant client Stripe associé à ce compte.' },
        { status: 404 }
      );
    }

    const host = req.headers.get('host');
    const protocol = req.headers.get('x-forwarded-proto') || 'https';
    const appUrl =
      process.env.APP_URL ||
      (host ? `${protocol}://${host}` : 'https://facturx-guard.vercel.app');

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${appUrl}/dashboard`,
    });

    return NextResponse.json({ url: portalSession.url });
  } catch (err: any) {
    console.error('Stripe portal error:', err);
    return NextResponse.json(
      { error: err.message || 'Erreur lors de l’accès au portail de facturation.' },
      { status: 500 }
    );
  }
}
