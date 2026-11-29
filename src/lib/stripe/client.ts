import Stripe from 'stripe';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';

export const stripe = STRIPE_SECRET_KEY
  ? new Stripe(STRIPE_SECRET_KEY, {
      apiVersion: '2025-02-24.acacia' as any,
    })
  : null;

export const PLANS = {
  PRO: {
    id: 'PRO',
    name: 'Pack PME & ETI',
    priceEur: 99,
    priceId: process.env.STRIPE_PRICE_PRO_MONTHLY || 'price_pro_monthly',
    auditsLimit: 'Illimité',
    apiAccess: true,
  },
  CABINET: {
    id: 'CABINET',
    name: 'Pack Cabinet & PDP Connect',
    priceEur: 249,
    priceId: process.env.STRIPE_PRICE_CABINET_MONTHLY || 'price_cabinet_monthly',
    auditsLimit: 'Illimité multi-dossiers',
    apiAccess: true,
  },
};
