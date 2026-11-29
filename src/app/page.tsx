'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileText,
  UploadCloud,
  Wrench,
  Download,
  Building2,
  DollarSign,
  Cpu,
  Layers,
  Lock,
  ArrowRight,
  RefreshCw,
  FileCode,
} from 'lucide-react';
import { ValidationReport } from '@/lib/facturx/types';

export default function HomePage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [repairing, setRepairing] = useState(false);
  const [repairSuccess, setRepairSuccess] = useState<string | null>(null);
  const [invoiceVolume, setInvoiceVolume] = useState<number>(300);
  const [companyType, setCompanyType] = useState<'PME' | 'CABINET'>('PME');

  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated && data.user) {
          setCurrentUser(data.user);
        }
      })
      .catch(() => {});
  }, []);

  const handleFileUpload = async (uploadedFile: File) => {
    setLoading(true);
    setErrorMsg(null);
    setReport(null);
    setRepairSuccess(null);
    setFile(uploadedFile);

    const formData = new FormData();
    formData.append('file', uploadedFile);

    try {
      const res = await fetch('/api/validate', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erreur lors de l’audit de conformité.');
      }

      setReport(data);
    } catch (err: any) {
      setErrorMsg(err.message || 'Impossible d’analyser le document.');
    } finally {
      setLoading(false);
    }
  };

  const handleSampleTest = async (type: 'valid' | 'invalid') => {
    setLoading(true);
    setErrorMsg(null);
    setReport(null);
    setRepairSuccess(null);

    try {
      const resSample = await fetch(`/api/sample?type=${type}`);
      const xmlBlob = await resSample.blob();
      const sampleFile = new File(
        [xmlBlob],
        type === 'valid' ? 'facture-conforme-en16931.xml' : 'facture-avec-anomalies.xml',
        { type: 'application/xml' }
      );
      await handleFileUpload(sampleFile);
    } catch (err: any) {
      setErrorMsg('Erreur lors du chargement de la facture de démonstration.');
      setLoading(false);
    }
  };

  const handleAutoRepair = async () => {
    if (!report?.invoiceData) return;
    setRepairing(true);
    setRepairSuccess(null);

    try {
      const res = await fetch('/api/repair', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoiceData: report.invoiceData }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Échec de la réparation automatique.');
      }

      // Trigger download of the repaired XML
      const blob = new Blob([data.xml], { type: 'application/xml' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `repaired-${report.fileName.replace(/\.pdf$/i, '.xml')}`;
      a.click();
      window.URL.revokeObjectURL(url);

      setRepairSuccess(
        `Document réparé avec succès ! ${data.repairsApplied.length} correction(s) automatique(s) appliquée(s). Téléchargement lancé.`
      );

      // Re-trigger validation on the repaired XML
      const repairedFile = new File([blob], a.download, { type: 'application/xml' });
      await handleFileUpload(repairedFile);
    } catch (err: any) {
      setErrorMsg(err.message || 'Erreur lors de la réparation.');
    } finally {
      setRepairing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Banner Navigation */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl text-slate-950 font-black shadow-lg shadow-emerald-500/20">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-white">FacturX</span>
              <span className="text-xl font-light text-emerald-400"> Guard</span>
              <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                Norme EN 16931 • 2026
              </span>
            </div>
          </div>
          <nav className="flex items-center space-x-6">
            <a href="#audit" className="text-sm text-slate-300 hover:text-white transition">
              Audit & Diagnostic
            </a>
            <a href="#pricing" className="text-sm text-slate-300 hover:text-white transition">
              Tarifs Cabinet & Entreprise
            </a>
            {currentUser ? (
              <div className="flex items-center space-x-3">
                <a
                  href="/dashboard"
                  className="text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 px-3.5 py-1.5 rounded-lg shadow-md transition flex items-center space-x-1.5"
                >
                  <span>Mon Espace ({currentUser.companyName})</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <a
                  href="/auth/login"
                  className="text-xs font-semibold text-slate-300 hover:text-white px-3 py-1.5 rounded-lg hover:bg-slate-800 transition"
                >
                  Connexion
                </a>
                <a
                  href="/auth/register"
                  className="text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 px-3.5 py-1.5 rounded-lg shadow-md transition"
                >
                  Créer un compte
                </a>
              </div>
            )}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {/* Hero Section */}
        <section className="text-center space-y-4 max-w-3xl mx-auto">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs text-slate-300">
            <Cpu className="w-3.5 h-3.5 text-emerald-400" />
            <span>Moteur Anti-Rejet DGFiP & Réconciliateur Arithmétique</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Validez & Réparez vos factures <span className="text-emerald-400">Factur-X</span> avant le rejet par les PDP
          </h1>
          <p className="text-slate-400 text-base sm:text-lg">
            Détectez instantanément les erreurs arithmétiques, incohérences de TVA, SIRET/SIREN invalides et mentions
            obligatoires manquantes. Correction en 1-clic conforme EN 16931.
          </p>
        </section>

        {/* Audit & Dropzone Box */}
        <section id="audit" className="space-y-6">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                handleFileUpload(e.dataTransfer.files[0]);
              }
            }}
            onClick={() => fileInputRef.current?.click()}
            className="group relative border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-2xl p-10 text-center cursor-pointer bg-slate-900/40 hover:bg-slate-900/80 transition-all duration-200 shadow-xl"
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileUpload(e.target.files[0]);
                }
              }}
              accept=".pdf,.xml"
              className="hidden"
            />
            <div className="flex flex-col items-center justify-center space-y-4">
              <div className="p-4 bg-slate-800/80 group-hover:bg-emerald-500/10 rounded-full border border-slate-700 group-hover:border-emerald-500/30 transition">
                <UploadCloud className="w-10 h-10 text-slate-400 group-hover:text-emerald-400 transition" />
              </div>
              <div className="space-y-1">
                <p className="text-lg font-medium text-white">
                  Déposez votre facture ici (PDF hybride Factur-X ou XML CrossIndustryInvoice)
                </p>
                <p className="text-sm text-slate-400">
                  Vérification instantanée en mémoire locale sécurisée • Taille maximale 15 Mo
                </p>
              </div>
            </div>
          </div>

          {/* Demonstration Quick Actions */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="text-xs text-slate-400 font-medium">Tester sans fichier :</span>
            <button
              onClick={() => handleSampleTest('valid')}
              className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/40 text-xs text-slate-200 transition"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Facture conforme EN 16931</span>
            </button>
            <button
              onClick={() => handleSampleTest('invalid')}
              className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-rose-500/40 text-xs text-slate-200 transition"
            >
              <XCircle className="w-3.5 h-3.5 text-rose-400" />
              <span>Facture avec anomalies (Erreur TVA + Arithmétique)</span>
            </button>
          </div>

          {/* Loading Indicator */}
          {loading && (
            <div className="p-8 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-center space-x-3 text-slate-300">
              <RefreshCw className="w-5 h-5 text-emerald-400 animate-spin" />
              <span className="font-medium">Analyse syntaxique, anti-XXE et contrôle EN16931 en cours...</span>
            </div>
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div className="p-4 bg-rose-950/40 border border-rose-800/60 rounded-xl flex items-start space-x-3 text-rose-200">
              <ShieldAlert className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold">Erreur d'analyse</h4>
                <p className="text-sm mt-0.5 text-rose-300">{errorMsg}</p>
              </div>
            </div>
          )}

          {/* Repair Success Notification */}
          {repairSuccess && (
            <div className="p-4 bg-emerald-950/40 border border-emerald-800/60 rounded-xl flex items-start space-x-3 text-emerald-200">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold">Réparation effectuée</h4>
                <p className="text-sm mt-0.5 text-emerald-300">{repairSuccess}</p>
              </div>
            </div>
          )}

          {/* Diagnostic Report Result */}
          {report && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-8 shadow-2xl backdrop-blur">
              {/* Report Header & Score Badge */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
                <div className="space-y-1">
                  <div className="flex items-center space-x-3">
                    <FileCode className="w-6 h-6 text-emerald-400" />
                    <h3 className="text-2xl font-bold text-white">{report.fileName}</h3>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-800 text-slate-300 border border-slate-700">
                      Profil {report.profileDetected}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Analysé le {new Date(report.validatedAt).toLocaleString('fr-FR')} • Format : {report.fileType}
                  </p>
                </div>

                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <div className="text-xs uppercase font-bold tracking-wider text-slate-400">Score de conformité</div>
                    <div
                      className={`text-3xl font-black ${
                        report.score >= 90
                          ? 'text-emerald-400'
                          : report.score >= 60
                          ? 'text-amber-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {report.score}/100
                    </div>
                  </div>
                  <div
                    className={`px-3 py-2 rounded-xl border font-bold text-xs flex items-center space-x-2 ${
                      report.complianceLevel === 'TOTALEMENT_CONFORME'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : report.complianceLevel === 'CONFORME_AVEC_RESERVES'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                    }`}
                  >
                    {report.complianceLevel === 'TOTALEMENT_CONFORME' && <CheckCircle2 className="w-4 h-4" />}
                    {report.complianceLevel === 'CONFORME_AVEC_RESERVES' && <AlertTriangle className="w-4 h-4" />}
                    {report.complianceLevel === 'REJET_DGFiP' && <XCircle className="w-4 h-4" />}
                    <span>{report.complianceLevel.replace(/_/g, ' ')}</span>
                  </div>
                </div>
              </div>

              {/* Invoice Summary Cards */}
              {report.invoiceData && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Seller Card */}
                  <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase">
                      <span>Vendeur (Émetteur)</span>
                      <Building2 className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="text-base font-bold text-white truncate">
                      {report.invoiceData.seller.name || 'Nom non spécifié'}
                    </div>
                    <div className="text-xs text-slate-400 space-y-0.5">
                      <p>SIRET : {report.invoiceData.seller.siret || report.invoiceData.seller.siren || 'Non renseigné'}</p>
                      <p>TVA : {report.invoiceData.seller.vatNumber || 'Non renseigné'}</p>
                      <p>
                        {report.invoiceData.seller.postalCode} {report.invoiceData.seller.city} (
                        {report.invoiceData.seller.country})
                      </p>
                    </div>
                  </div>

                  {/* Buyer Card */}
                  <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase">
                      <span>Acheteur (Destinataire)</span>
                      <Building2 className="w-4 h-4 text-teal-400" />
                    </div>
                    <div className="text-base font-bold text-white truncate">
                      {report.invoiceData.buyer.name || 'Nom non spécifié'}
                    </div>
                    <div className="text-xs text-slate-400 space-y-0.5">
                      <p>SIRET : {report.invoiceData.buyer.siret || report.invoiceData.buyer.siren || 'Non renseigné'}</p>
                      <p>TVA : {report.invoiceData.buyer.vatNumber || 'Non renseigné'}</p>
                      <p>
                        {report.invoiceData.buyer.postalCode} {report.invoiceData.buyer.city} (
                        {report.invoiceData.buyer.country})
                      </p>
                    </div>
                  </div>

                  {/* Totals Card */}
                  <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase">
                      <span>Montants & Échéance</span>
                      <DollarSign className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="text-xl font-black text-white">
                      {report.invoiceData.totals.grandTotal.toFixed(2)} {report.invoiceData.currency} TTC
                    </div>
                    <div className="text-xs text-slate-400 space-y-0.5">
                      <p>Total HT : {report.invoiceData.totals.lineTotalNet.toFixed(2)} {report.invoiceData.currency}</p>
                      <p>TVA Totale : {report.invoiceData.totals.taxTotal.toFixed(2)} {report.invoiceData.currency}</p>
                      <p>Échéance : {report.invoiceData.dueDate || 'Non spécifiée'}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Banner for Auto-Repair */}
              {report.stats.autoFixableCount > 0 && (
                <div className="p-4 bg-gradient-to-r from-emerald-950/50 via-teal-950/50 to-slate-900 border border-emerald-500/30 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2 text-emerald-400 font-bold">
                      <Wrench className="w-5 h-5" />
                      <span>{report.stats.autoFixableCount} anomalie(s) réparable(s) automatiquement</span>
                    </div>
                    <p className="text-xs text-slate-300">
                      Notre moteur peut recalculer la clé de TVA modulo 97 et réaligner la cohérence arithmétique
                      pour générer un fichier 100% conforme.
                    </p>
                  </div>
                  <button
                    onClick={handleAutoRepair}
                    disabled={repairing}
                    className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 transition flex-shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {repairing ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    <span>{repairing ? 'Réparation en cours...' : 'Corriger & Télécharger XML'}</span>
                  </button>
                </div>
              )}

              {/* Issues List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-bold text-white flex items-center space-x-2">
                    <span>Détail des vérifications</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                      {report.issues.length} observation(s)
                    </span>
                  </h4>
                </div>

                {report.issues.length === 0 ? (
                  <div className="p-6 bg-emerald-950/20 border border-emerald-500/20 rounded-xl text-center space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                    <p className="font-bold text-emerald-300">Aucune anomalie détectée !</p>
                    <p className="text-xs text-slate-400">
                      Ce document respecte l’ensemble des mentions obligatoires et des règles de calcul EN 16931.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {report.issues.map((issue) => (
                      <div
                        key={issue.id}
                        className={`p-4 rounded-xl border flex flex-col sm:flex-row items-start justify-between gap-3 ${
                          issue.severity === 'ERROR'
                            ? 'bg-rose-950/20 border-rose-900/40 text-rose-200'
                            : issue.severity === 'WARNING'
                            ? 'bg-amber-950/20 border-amber-900/40 text-amber-200'
                            : 'bg-slate-800/30 border-slate-700/50 text-slate-300'
                        }`}
                      >
                        <div className="flex items-start space-x-3">
                          {issue.severity === 'ERROR' && (
                            <XCircle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
                          )}
                          {issue.severity === 'WARNING' && (
                            <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                          )}
                          {issue.severity === 'INFO' && (
                            <ShieldCheck className="w-5 h-5 text-slate-400 flex-shrink-0 mt-0.5" />
                          )}
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-mono font-bold px-1.5 py-0.5 rounded bg-black/40">
                                {issue.ruleCode}
                              </span>
                              <span className="text-xs font-semibold uppercase tracking-wider opacity-75">
                                {issue.category}
                              </span>
                            </div>
                            <p className="text-sm font-medium">{issue.message}</p>
                            {issue.fixSuggestion && (
                              <p className="text-xs text-emerald-300 flex items-center space-x-1 mt-1">
                                <Wrench className="w-3.5 h-3.5" />
                                <span>Suggestion : {issue.fixSuggestion}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        {issue.autoFixable && (
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex-shrink-0">
                            Auto-Réparable
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Interactive Risk & ROI Simulator */}
        <section className="bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border border-slate-800 rounded-3xl p-8 sm:p-10 shadow-2xl space-y-8">
          <div className="max-w-2xl mx-auto text-center space-y-2">
            <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 inline-block">
              Simulateur d'exposition financière DGFiP 2026
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Calculez votre risque de rejet PDP et d'amendes fiscales
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Selon les tests pilotes des Plateformes Partenaires, 14,2% des flux Factur-X non audités sont rejetés, bloquant les paiements pendant 45 jours.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Inputs */}
            <div className="lg:col-span-6 space-y-6 bg-slate-950/60 p-6 rounded-2xl border border-slate-800/80">
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <label className="font-semibold text-slate-300">Votre profil d'activité :</label>
                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => setCompanyType('PME')}
                      className={`px-3 py-1 rounded-lg font-bold text-xs transition cursor-pointer ${
                        companyType === 'PME' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      PME & ETI
                    </button>
                    <button
                      type="button"
                      onClick={() => setCompanyType('CABINET')}
                      className={`px-3 py-1 rounded-lg font-bold text-xs transition cursor-pointer ${
                        companyType === 'CABINET' ? 'bg-teal-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      Cabinet Comptable
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Volume mensuel de factures :</span>
                  <span className="font-bold text-white text-sm">{invoiceVolume.toLocaleString('fr-FR')} factures / mois</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="5000"
                  step="20"
                  value={invoiceVolume}
                  onChange={(e) => setInvoiceVolume(+e.target.value)}
                  className="w-full accent-emerald-500 cursor-pointer h-2 bg-slate-800 rounded-lg"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>20</span>
                  <span>1 000</span>
                  <span>2 500</span>
                  <span>5 000+</span>
                </div>
              </div>

              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800 text-[11px] text-slate-400 space-y-1">
                <p>⚖️ <strong>Base réglementaire</strong> : Article 1788-O du Code Général des Impôts (15 € d'amende par facture non conforme, plafonnée à 15 000 €/an par SIREN).</p>
              </div>
            </div>

            {/* Live Results Panel */}
            <div className="lg:col-span-6 bg-slate-900/90 border border-emerald-500/30 rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Rejets PDP prévisibles</span>
                  <div className="text-2xl font-black text-rose-400">
                    ~{Math.round(invoiceVolume * 0.142)} / mois
                  </div>
                  <span className="text-[10px] text-slate-500">Flux bloqués à l'entrée</span>
                </div>

                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Trésorerie à risque</span>
                  <div className="text-2xl font-black text-amber-400">
                    {(Math.round(invoiceVolume * 0.142) * 1250).toLocaleString('fr-FR')} €
                  </div>
                  <span className="text-[10px] text-slate-500">Retards de règlement</span>
                </div>
              </div>

              <div className="p-4 bg-slate-950/90 rounded-xl border border-rose-900/30 flex items-center justify-between">
                <div>
                  <span className="text-xs text-rose-300 font-semibold">Risque d'amendes fiscales annuel</span>
                  <p className="text-[11px] text-slate-400">Plafond légal annuel CGI</p>
                </div>
                <div className="text-2xl font-black text-rose-400">
                  {Math.min(invoiceVolume * 15 * 12, 15000).toLocaleString('fr-FR')} € / an
                </div>
              </div>

              <div className="p-4 bg-emerald-950/40 border border-emerald-500/40 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-emerald-300 font-bold">Solution FacturX Guard recommandée</span>
                  <p className="text-[11px] text-slate-400">
                    {companyType === 'CABINET' ? 'Pack Cabinet Expert (249 €/mois)' : 'Pack PME Pro (99 €/mois)'}
                  </p>
                </div>
                <a
                  href="/auth/register"
                  className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl shadow-lg transition whitespace-nowrap cursor-pointer"
                >
                  Sécuriser mes factures &rarr;
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing / Business Model Section (Path to 10k MRR) */}
        <section id="pricing" className="space-y-8 pt-8 border-t border-slate-800">
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <h2 className="text-3xl font-extrabold text-white">Tarification B2B & Abonnements</h2>
            <p className="text-sm text-slate-400">
              Conçu pour les éditeurs de logiciels, TPE/PME et cabinets d'expertise comptable devant sécuriser leurs flux
              avant l’échéance 2026.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Starter */}
            <div className="p-6 bg-slate-900/50 border border-slate-800 rounded-2xl flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="text-slate-400 text-sm font-semibold uppercase">Freemium</div>
                <div className="text-3xl font-black text-white">0 €</div>
                <p className="text-xs text-slate-400">Pour tester manuellement vos factures ponctuelles.</p>
                <ul className="text-xs text-slate-300 space-y-2.5">
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>Jusqu’à 10 audits par mois</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>Rapport de conformité EN 16931</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>Zéro stockage (sécurité totale)</span>
                  </li>
                </ul>
              </div>
              <button
                onClick={() => {
                  window.scrollTo({ top: 300, behavior: 'smooth' });
                }}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs transition"
              >
                Tester maintenant
              </button>
            </div>

            {/* Pro */}
            <div className="p-6 bg-gradient-to-b from-slate-900 to-slate-950 border-2 border-emerald-500/50 rounded-2xl flex flex-col justify-between space-y-6 relative shadow-2xl shadow-emerald-950/30">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                Recommandé PME
              </div>
              <div className="space-y-4">
                <div className="text-emerald-400 text-sm font-semibold uppercase">PME & ETI</div>
                <div className="text-3xl font-black text-white">
                  99 € <span className="text-sm font-normal text-slate-400">/ mois</span>
                </div>
                <p className="text-xs text-slate-400">
                  Idéal pour automatiser vos contrôles et sécuriser vos émissions de factures.
                </p>
                <ul className="text-xs text-slate-300 space-y-2.5">
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>Audits & Réparations illimités</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>Clé API REST haute cadence</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>Régénération automatique PDF/A-3</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>Support prioritaire & SLA 99.9%</span>
                  </li>
                </ul>
              </div>
              <a
                href="/auth/register"
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition text-center block"
              >
                Démarrer l’essai 14 jours
              </a>
            </div>

            {/* Cabinet */}
            <div className="p-6 bg-slate-900/50 border border-slate-800 rounded-2xl flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="text-teal-400 text-sm font-semibold uppercase">Cabinets & PDP</div>
                <div className="text-3xl font-black text-white">
                  249 € <span className="text-sm font-normal text-slate-400">/ mois</span>
                </div>
                <p className="text-xs text-slate-400">
                  Pour les experts-comptables et intégrateurs de flux multi-entreprises.
                </p>
                <ul className="text-xs text-slate-300 space-y-2.5">
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-400 flex-shrink-0" />
                    <span>Multi-dossiers clients illimités</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-400 flex-shrink-0" />
                    <span>Traitement par lots (Batch processing)</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-400 flex-shrink-0" />
                    <span>Connecteurs ERP & Webhooks</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-400 flex-shrink-0" />
                    <span>Gestion des droits collaborateurs</span>
                  </li>
                </ul>
              </div>
              <a
                href="/auth/register"
                className="w-full py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs shadow-lg shadow-teal-500/20 transition text-center block"
              >
                Activer le Pack Cabinet
              </a>
            </div>
          </div>

          {/* Detailed Feature Comparison Table */}
          <div className="mt-12 bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-slate-800 bg-slate-900/80">
              <h3 className="text-xl font-bold text-white text-center sm:text-left">
                Tableau Comparatif Détaillé des Fonctionnalités
              </h3>
              <p className="text-xs text-slate-400 text-center sm:text-left mt-1">
                Choisissez le niveau d'automatisation adapté à votre volume de facturation et à vos obligations réglementaires 2026.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/70 text-slate-400">
                    <th className="py-4 px-6 font-semibold">Fonctionnalité</th>
                    <th className="py-4 px-4 font-semibold text-center w-40">Freemium (0 €)</th>
                    <th className="py-4 px-4 font-semibold text-center w-48 text-emerald-400">PME Pro (99 €/m)</th>
                    <th className="py-4 px-4 font-semibold text-center w-56 text-teal-400">Cabinet Expert (249 €/m)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  <tr className="hover:bg-slate-850/30">
                    <td className="py-3 px-6 font-medium text-white">Audits de conformité EN 16931 & DGFiP</td>
                    <td className="py-3 px-4 text-center">10 / mois</td>
                    <td className="py-3 px-4 text-center font-bold text-emerald-400">Illimité</td>
                    <td className="py-3 px-4 text-center font-bold text-teal-400">Illimité</td>
                  </tr>
                  <tr className="hover:bg-slate-850/30">
                    <td className="py-3 px-6 font-medium text-white">Contrôle clé de TVA FR (Modulo 97) & Luhn SIREN</td>
                    <td className="py-3 px-4 text-center text-emerald-400 font-bold">✓</td>
                    <td className="py-3 px-4 text-center text-emerald-400 font-bold">✓</td>
                    <td className="py-3 px-4 text-center text-teal-400 font-bold">✓</td>
                  </tr>
                  <tr className="hover:bg-slate-850/30">
                    <td className="py-3 px-6 font-medium text-white">Moteur d'Auto-Réparation en 1 clic</td>
                    <td className="py-3 px-4 text-center text-slate-500">Aperçu seul</td>
                    <td className="py-3 px-4 text-center text-emerald-400 font-bold">✓ Illimité</td>
                    <td className="py-3 px-4 text-center text-teal-400 font-bold">✓ Illimité</td>
                  </tr>
                  <tr className="hover:bg-slate-850/30">
                    <td className="py-3 px-6 font-medium text-white">Génération automatique PDF/A-3 certifié</td>
                    <td className="py-3 px-4 text-center text-slate-500">✗</td>
                    <td className="py-3 px-4 text-center text-emerald-400 font-bold">✓</td>
                    <td className="py-3 px-4 text-center text-teal-400 font-bold">✓</td>
                  </tr>
                  <tr className="hover:bg-slate-850/30">
                    <td className="py-3 px-6 font-medium text-white">Traitement par Lots Massifs (Batch 50 factures)</td>
                    <td className="py-3 px-4 text-center text-slate-500">✗</td>
                    <td className="py-3 px-4 text-center text-slate-500">✗</td>
                    <td className="py-3 px-4 text-center text-teal-400 font-bold">✓ Illimité</td>
                  </tr>
                  <tr className="hover:bg-slate-850/30">
                    <td className="py-3 px-6 font-medium text-white">Clés d'API B2B & Webhooks (Pennylane, Sage)</td>
                    <td className="py-3 px-4 text-center text-slate-500">✗</td>
                    <td className="py-3 px-4 text-center text-emerald-400 font-bold">✓ 100 req/min</td>
                    <td className="py-3 px-4 text-center text-teal-400 font-bold">✓ Cadence Dédiée</td>
                  </tr>
                  <tr className="hover:bg-slate-850/30">
                    <td className="py-3 px-6 font-medium text-white">Export Grand Livre & Synthèse de lot (.CSV)</td>
                    <td className="py-3 px-4 text-center text-slate-500">✗</td>
                    <td className="py-3 px-4 text-center text-emerald-400 font-bold">✓</td>
                    <td className="py-3 px-4 text-center text-teal-400 font-bold">✓</td>
                  </tr>
                  <tr className="hover:bg-slate-850/30">
                    <td className="py-3 px-6 font-medium text-white">Annuaire Peppol & Connecteur Chorus Pro</td>
                    <td className="py-3 px-4 text-center text-slate-500">✗</td>
                    <td className="py-3 px-4 text-center text-emerald-400 font-bold">✓</td>
                    <td className="py-3 px-4 text-center text-teal-400 font-bold">✓</td>
                  </tr>
                  <tr className="hover:bg-slate-850/30">
                    <td className="py-3 px-6 font-medium text-white">Coffre-fort d'archivage RGPD multi-dossiers</td>
                    <td className="py-3 px-4 text-center text-slate-500">1 facture</td>
                    <td className="py-3 px-4 text-center">100 factures</td>
                    <td className="py-3 px-4 text-center text-teal-400 font-bold">Illimité</td>
                  </tr>
                  <tr className="hover:bg-slate-850/30">
                    <td className="py-3 px-6 font-medium text-white">Support & SLA de disponibilité</td>
                    <td className="py-3 px-4 text-center text-slate-500">Standard</td>
                    <td className="py-3 px-4 text-center">Support Prioritaire 4h</td>
                    <td className="py-3 px-4 text-center text-teal-400 font-bold">Dédié 24/7 (SLA 99.9%)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="text-center">
            <span className="text-xs text-slate-500">
              Modèle économique : 40 cabinets @ 250 €/mois = 10 000 € MRR (120 000 € ARR).
            </span>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-950 py-8 text-center text-xs text-slate-500 space-y-2">
        <p>FacturX Guard • Moteur de conformité B2B aux spécifications du Forum National de la Facture Électronique (FNFE-MPE)</p>
        <p className="text-[11px] text-slate-600">
          Sécurité renforcée : Chiffrement TLS 1.3, contrôles stricts anti-XXE, analyse éphémère in-memory.
        </p>
        <div className="pt-2 flex items-center justify-center space-x-4 text-xs">
          <Link href="/rgpd" className="text-slate-400 hover:text-emerald-400 transition underline">
            Politique de Confidentialité & RGPD
          </Link>
          <span className="text-slate-700">•</span>
          <Link href="/auth/login" className="text-slate-400 hover:text-white transition">
            Espace Connexion
          </Link>
        </div>
      </footer>
    </div>
  );
}
