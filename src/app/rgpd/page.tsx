import React from 'react';
import Link from 'next/link';
import { ShieldCheck, ArrowLeft, Lock, FileText, CheckCircle2, RefreshCw, Trash2, Download } from 'lucide-react';

export const metadata = {
  title: 'Politique de Confidentialité & Conformité RGPD | FacturX Guard',
  description:
    'Découvrez les engagements de FacturX Guard concernant la protection des données personnelles et la conformité au Règlement Général sur la Protection des Données (RGPD - UE 2016/679).',
};

export default function RgpdPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      {/* Top Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2">
            <div className="p-2 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl text-slate-950">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-white">FacturX</span>
            <span className="text-lg font-light text-emerald-400">Guard</span>
          </Link>
          <Link
            href="/dashboard"
            className="text-xs text-slate-400 hover:text-white flex items-center space-x-1.5 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour à l'application</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="space-y-3 text-center sm:text-left">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Conformité Européenne RGPD (Règlement UE 2016/679)</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Politique de Confidentialité & Protection des Données
          </h1>
          <p className="text-slate-400 text-sm">
            Dernière mise à jour : 29 novembre 2026 • Entrée en vigueur immédiate
          </p>
        </div>

        {/* 1. Introduction & DPO */}
        <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-white flex items-center space-x-2">
            <span>1. Responsable de Traitement & Délégué aux Données (DPO)</span>
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            La plateforme <strong>FacturX Guard</strong> est exploitée dans le strict respect de la réglementation française et européenne sur les données personnelles (Loi Informatique et Libertés du 6 janvier 1978 modifiée et Règlement Général sur la Protection des Données n° 2016/679 - RGPD).
          </p>
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 space-y-1">
            <p><strong>Responsable de traitement :</strong> FacturX Guard SAS</p>
            <p><strong>Délégué à la Protection des Données (DPO) :</strong> dpo@facturx-guard.com</p>
            <p><strong>Hébergement des serveurs :</strong> Union Européenne (Région Paris / Francfort - ISO 27001)</p>
          </div>
        </section>

        {/* 2. Données collectées */}
        <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-white">2. Données Personnelles Collectées</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Nous limitons strictement la collecte des données au principe de <em>minimisation des données</em> (Article 5 du RGPD) :
          </p>
          <ul className="text-xs text-slate-300 space-y-2 list-disc pl-5">
            <li><strong>Données de compte :</strong> Adresse email professionnelle, nom de l'entreprise ou cabinet comptable, numéro SIREN/SIRET, mot de passe haché (algorithme cryptographique sécurisé PBKDF2/SHA-256).</li>
            <li><strong>Données de facturation B2B :</strong> Fichiers XML Factur-X et PDF hybrides soumis pour contrôle EN 16931 (mentions légales émetteur/destinataire, montants HT/TTC, ventilations de TVA).</li>
            <li><strong>Données techniques :</strong> Logs d'accès d'audit, adresses IP tronquées pour la sécurité anti-bruteforce, jetons de session chiffrés.</li>
          </ul>
        </section>

        {/* 3. Finalités & Bases Légales */}
        <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-white">3. Finalités du Traitement & Base Légale</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-300">
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-1.5">
              <span className="font-bold text-emerald-400">Contrôle de Conformité EN 16931</span>
              <p>Validation syntaxique et sémantique des factures pour prévenir les rejets par les PDP et Chorus Pro (Base : Exécution du contrat - Art. 6.1.b).</p>
            </div>
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-1.5">
              <span className="font-bold text-teal-400">Attestation Fiscale DGFiP</span>
              <p>Génération de certificats d'audit horodatés avec empreinte cryptographique SHA-256 (Base : Obligation légale - Réforme 2026).</p>
            </div>
          </div>
        </section>

        {/* 4. Vos Droits RGPD */}
        <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
          <h2 className="text-xl font-bold text-white">4. Vos Droits selon les Articles 15 à 22 du RGPD</h2>
          <p className="text-xs text-slate-300">
            En tant qu'utilisateur professionnel, vous disposez de droits garantis et directement automatisés sur notre plateforme :
          </p>

          <div className="space-y-3">
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex items-start space-x-3">
              <Download className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <span className="font-bold text-white">Droit à la Portabilité (Article 20 du RGPD)</span>
                <p className="text-slate-300">
                  Vous pouvez télécharger à tout moment l'intégralité de vos données, factures sauvegardées, clés API et historiques sous forme de fichier structuré JSON directement depuis votre tableau de bord.
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex items-start space-x-3">
              <Trash2 className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <span className="font-bold text-white">Droit à l'Effacement / "Droit à l'Oubli" (Article 17 du RGPD)</span>
                <p className="text-slate-300">
                  Vous pouvez demander la suppression irréversible de votre compte et de l'ensemble de vos factures stockées en un clic depuis les paramètres de votre compte ou par simple email au DPO.
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex items-start space-x-3">
              <Lock className="w-5 h-5 text-sky-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <span className="font-bold text-white">Engagement de Non-Cession & Souveraineté</span>
                <p className="text-slate-300">
                  FacturX Guard <strong>ne vend, ne loue et ne partage aucune de vos données comptables ou professionnelles</strong> à des régies publicitaires ou tiers commerciaux. Vos données ne quittent jamais l'Espace Économique Européen.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Contact & Réclamations */}
        <section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-white">5. Exercer vos Droits & Contact</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Pour exercer l'un quelconque de vos droits ou pour toute question relative à vos données, contactez notre DPO à : <a href="mailto:dpo@facturx-guard.com" className="text-emerald-400 underline">dpo@facturx-guard.com</a>.
          </p>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Si vous estimez que vos droits ne sont pas respectés après nous avoir contactés, vous disposez du droit d'introduire une réclamation auprès de l'autorité de contrôle française compétente : la Commission Nationale de l'Informatique et des Libertés (CNIL - www.cnil.fr).
          </p>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-6 text-center text-xs text-slate-500">
        FacturX Guard © 2026 • Conforme RGPD (UE 2016/679) & Norme EN 16931 • Tous droits réservés.
      </footer>
    </div>
  );
}
