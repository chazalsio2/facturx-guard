import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe/client';
import { db } from '@/lib/auth/db';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  if (!stripe) {
    return NextResponse.json({ received: true });
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get('stripe-signature');

  if (!webhookSecret || !signature) {
    return NextResponse.json({ error: 'Webhook secret ou signature manquant.' }, { status: 400 });
  }

  const body = await req.text();
  let event: any;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    return NextResponse.json({ error: 'Signature invalide.' }, { status: 400 });
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object;
      const userId = session.metadata?.userId;
      const targetPlan = session.metadata?.targetPlan as 'PRO' | 'CABINET';

      if (userId && targetPlan) {
        db.updateUser(userId, {
          plan: targetPlan,
          stripeSubscriptionId: session.subscription as string,
        });
      }
      break;
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object;
      const customerId = subscription.customer as string;

      // Find user with this customerId
      for (const u of Object.values((db as any).getDb?.()?.users || {})) {
        if ((u as any).stripeCustomerId === customerId) {
          db.updateUser((u as any).id, { plan: 'FREE' });
        }
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
