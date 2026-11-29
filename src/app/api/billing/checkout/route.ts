import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserFromRequest } from '@/lib/auth/session';
import { stripe, PLANS } from '@/lib/stripe/client';
import { db } from '@/lib/auth/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const user = getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Veuillez vous connecter pour vous abonner.' }, { status: 401 });
    }

    const body = await req.json();
    const { plan } = body as { plan: 'PRO' | 'CABINET' };

    if (!plan || !PLANS[plan]) {
      return NextResponse.json({ error: 'Plan d’abonnement invalide.' }, { status: 400 });
    }

    const host = req.headers.get('host');
    const protocol = req.headers.get('x-forwarded-proto') || 'https';
    const appUrl =
      process.env.APP_URL ||
      (host ? `${protocol}://${host}` : 'https://facturx-guard.vercel.app');

    const stripeKey = process.env.STRIPE_SECRET_KEY || '';

    // If Stripe is configured, create real Stripe Checkout Session
    if (stripe && stripeKey && stripeKey.startsWith('sk_')) {
      let customerId = user.stripeCustomerId;
      if (!customerId) {
        try {
          const customer = await stripe.customers.create({
            email: user.email,
            name: user.companyName,
            metadata: { userId: user.id },
          });
          customerId = customer.id;
          db.updateUser(user.id, { stripeCustomerId: customerId });
        } catch (e: any) {
          console.warn('Customer creation fallback:', e.message);
        }
      }

      const session = await stripe.checkout.sessions.create({
        customer: customerId || undefined,
        customer_email: customerId ? undefined : user.email,
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'eur',
              product_data: {
                name: `FacturX Guard - ${PLANS[plan].name}`,
                description: 'Abonnement B2B mensuel pour la conformité Factur-X 2026',
              },
              unit_amount: PLANS[plan].priceEur * 100, // cents (9900 or 24900)
              recurring: { interval: 'month' },
            },
            quantity: 1,
          },
        ],
        mode: 'subscription',
        success_url: `${appUrl}/dashboard?session_id={CHECKOUT_SESSION_ID}&upgraded=true`,
        cancel_url: `${appUrl}/dashboard?canceled=true`,
        metadata: {
          userId: user.id,
          targetPlan: plan,
        },
      });

      return NextResponse.json({ url: session.url });
    }

    // Sandbox / Instant Activation Fallback when Stripe keys are not yet deployed
    db.updateUserPlan(user.id, plan);

    const response = NextResponse.json({
      success: true,
      directUpgrade: true,
      message: `Félicitations ! Votre compte a été mis à niveau vers le forfait ${PLANS[plan].name}.`,
      url: `${appUrl}/dashboard?upgraded=true`,
    });

    const { signSessionToken } = await import('@/lib/auth/security');
    const { SESSION_COOKIE_NAME } = await import('@/lib/auth/session');
    const refreshedToken = signSessionToken({
      userId: user.id,
      email: user.email,
      companyName: user.companyName,
      plan: plan,
    });

    response.cookies.set(SESSION_COOKIE_NAME, refreshedToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err: any) {
    console.error('Stripe checkout error:', err);
    return NextResponse.json({ error: err.message || 'Erreur lors de la création du paiement Stripe.' }, { status: 500 });
  }
}
