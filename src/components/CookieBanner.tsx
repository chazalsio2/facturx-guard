'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShieldCheck, Check, X } from 'lucide-react';

export default function CookieBanner() {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setMounted(true);
    const consent = localStorage.getItem('fx_rgpd_consent');
    if (!consent) {
      // Show banner after brief delay
      const timer = setTimeout(() => setVisible(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('fx_rgpd_consent', 'accepted');
    setVisible(false);
  };

  const handleNecessaryOnly = () => {
    localStorage.setItem('fx_rgpd_consent', 'necessary_only');
    setVisible(false);
  };

  if (!mounted || !visible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-lg z-50 animate-in fade-in slide-in-from-bottom-5 duration-300">
      <div className="bg-slate-900/95 border border-slate-700/80 rounded-2xl p-5 shadow-2xl backdrop-blur-md space-y-3">
        <div className="flex items-start justify-between space-x-3">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-bold text-white">Respect de votre vie privée (RGPD)</h4>
          </div>
          <button
            onClick={handleNecessaryOnly}
            className="text-slate-400 hover:text-white p-1"
            title="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          FacturX Guard utilise uniquement des cookies strictement nécessaires à l'authentification sécurisée et au fonctionnement du moteur d'audit Factur-X.
          Aucun traceur publicitaire ou revente de données tiers. Vos flux comptables restent strictement confidentiels et hébergés en Union Européenne.
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-1">
          <Link
            href="/rgpd"
            className="text-xs text-emerald-400 hover:underline font-medium self-center sm:self-auto"
          >
            Politique de Confidentialité RGPD
          </Link>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleNecessaryOnly}
              className="px-3 py-1.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-xs text-slate-300 font-medium transition cursor-pointer"
            >
              Nécessaires seuls
            </button>
            <button
              onClick={handleAccept}
              className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow-lg shadow-emerald-500/20"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Tout Accepter</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
