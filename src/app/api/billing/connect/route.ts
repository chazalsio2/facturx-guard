import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserFromRequest } from '@/lib/auth/session';
import { stripe } from '@/lib/stripe/client';

export const runtime = 'nodejs';

/**
 * Stripe Connect Onboarding for Accounting Firms / PDP Integrators
 */
export async function POST(req: NextRequest) {
  try {
    const user = getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    if (!stripe || !process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json(
        { error: 'Clé Stripe non configurée.' },
        { status: 400 }
      );
    }

    const host = req.headers.get('host');
    const protocol = req.headers.get('x-forwarded-proto') || 'https';
    const appUrl =
      process.env.APP_URL ||
      (host ? `${protocol}://${host}` : 'https://facturx-guard.vercel.app');

    // Create a Custom/Standard Connect account for European B2B firm
    const account = await stripe.accounts.create({
      type: 'express',
      country: 'FR',
      email: user.email,
      business_type: 'company',
      company: {
        name: user.companyName,
      },
      capabilities: {
        transfers: { requested: true },
        card_payments: { requested: true },
      },
    });

    const accountLink = await stripe.accountLinks.create({
      account: account.id,
      refresh_url: `${appUrl}/dashboard?connect=refresh`,
      return_url: `${appUrl}/dashboard?connect=success`,
      type: 'account_onboarding',
    });

    return NextResponse.json({ url: accountLink.url, accountId: account.id });
  } catch (err: any) {
    console.error('Stripe Connect error:', err);
    return NextResponse.json(
      { error: err.message || 'Erreur lors de la création du compte Connect.' },
      { status: 500 }
    );
  }
}
