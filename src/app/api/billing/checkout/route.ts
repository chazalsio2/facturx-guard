import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserFromRequest } from '@/lib/auth/session';
import { stripe, PLANS } from '@/lib/stripe/client';
import { db } from '@/lib/auth/db';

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

    // If Stripe is configured with a real live/test key, use Stripe Checkout
    if (stripe && process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.startsWith('sk_')) {
      // Find or create customer
      let customerId = user.stripeCustomerId;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.email,
          name: user.companyName,
          metadata: { userId: user.id },
        });
        customerId = customer.id;
        db.updateUser(user.id, { stripeCustomerId: customerId });
      }

      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        payment_method_types: ['card', 'sepa_debit'],
        billing_address_collection: 'required',
        tax_id_collection: { enabled: true },
        line_items: [
          {
            price_data: {
              currency: 'eur',
              product_data: {
                name: `FacturX Guard - ${PLANS[plan].name}`,
                description: 'Abonnement B2B mensuel pour la conformité Factur-X 2026',
              },
              unit_amount: PLANS[plan].priceEur * 100, // cents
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

    // Seamless Dev / Fast-Onboarding Mode:
    // If Stripe keys are not yet pasted, instantly upgrade the user account to unlock the full SaaS experience
    db.updateUser(user.id, { plan });
    return NextResponse.json({
      url: `${appUrl}/dashboard?upgraded=true&mode=demo_instant`,
      message: `Votre compte a été activé sur le forfait ${PLANS[plan].name} !`,
    });
  } catch (err: any) {
    console.error('Stripe checkout error:', err);
    return NextResponse.json({ error: err.message || 'Erreur lors de la création du paiement.' }, { status: 500 });
  }
}
