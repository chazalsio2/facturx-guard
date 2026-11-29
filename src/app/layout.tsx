import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FacturX Guard | Audit & Auto-Réparation Factur-X B2B (Norme EN 16931)',
  description:
    'Plateforme B2B de vérification de conformité et auto-réparation des factures électroniques Factur-X pour la réforme DGFiP 2026.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className="dark">
      <body className="bg-slate-950 text-slate-100 antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
