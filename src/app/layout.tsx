import type { Metadata } from 'next';
import './globals.css';
import CookieBanner from '@/components/CookieBanner';

export const metadata: Metadata = {
  metadataBase: new URL('https://facturx-guard.vercel.app'),
  title: 'FacturX Guard | Audit & Auto-Réparation Factur-X B2B (Norme EN 16931)',
  description:
    'Plateforme B2B de contrôle de conformité et auto-réparation instantanée des factures électroniques Factur-X & UBL pour la réforme DGFiP 2026.',
  keywords: [
    'Factur-X',
    'EN 16931',
    'DGFiP 2026',
    'Facture électronique',
    'PDP',
    'PPF',
    'Peppol',
    'Chorus Pro',
    'Auto-réparation TVA',
    'Luhn SIREN',
    'Expert comptable B2B',
  ],
  authors: [{ name: 'FacturX Guard Engineering Team' }],
  openGraph: {
    title: 'FacturX Guard | Validez & Réparez vos factures Factur-X',
    description:
      'Évitez les rejets par les Plateformes de Dématérialisation Partenaires (PDP) grâce à l’auto-réparation en 1 clic et à l’audit EN 16931.',
    url: 'https://facturx-guard.vercel.app',
    siteName: 'FacturX Guard',
    locale: 'fr_FR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FacturX Guard | Audit Factur-X & Réforme DGFiP 2026',
    description:
      'Audit syntaxique, validation TVA FR modulo 97 et réparation déterministe pour PME et cabinets comptables.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'FacturX Guard',
    operatingSystem: 'All',
    applicationCategory: 'BusinessApplication',
    offers: {
      '@type': 'Offer',
      price: '0.00',
      priceCurrency: 'EUR',
    },
    description:
      'Moteur d’audit syntaxique, vérification EN 16931 et auto-réparation de factures électroniques Factur-X et UBL avant transmission aux PDP.',
  };

  return (
    <html lang="fr" className="dark">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="bg-slate-950 text-slate-100 antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
        <CookieBanner />
      </body>
    </html>
  );
}
