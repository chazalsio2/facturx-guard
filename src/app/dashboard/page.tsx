'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  Key,
  CreditCard,
  LogOut,
  RefreshCw,
  Plus,
  Trash2,
  Copy,
  ExternalLink,
  Code2,
  Check,
  TrendingUp,
  FileCheck,
  Clock,
  Sparkles,
  AlertCircle,
  Bookmark,
  FolderArchive,
  Save,
  FileSpreadsheet,
  Search,
  Filter,
  Lightbulb,
  Send,
  X,
} from 'lucide-react';
import { ValidationReport } from '@/lib/facturx/types';

interface UserProfile {
  id: string;
  email: string;
  companyName: string;
  plan: 'FREE' | 'PRO' | 'CABINET';
  role?: 'ADMIN' | 'USER';
  siren?: string;
  auditsCount: number;
}

interface ApiKeyItem {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt?: string;
  requestCount: number;
}

interface SavedInvoiceItem {
  id: string;
  fileName: string;
  fileType: string;
  score: number;
  complianceLevel: string;
  grandTotal: number;
  currency: string;
  xmlContent?: string;
  createdAt: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [activeTab, setActiveTab] = useState<'audit' | 'saved' | 'batch' | 'keys' | 'billing'>('audit');

  // Audit state
  const [file, setFile] = useState<File | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [repairing, setRepairing] = useState(false);
  const [repairSuccess, setRepairSuccess] = useState<string | null>(null);
  const [savingInvoice, setSavingInvoice] = useState(false);
  const [savedSuccessMsg, setSavedSuccessMsg] = useState<string | null>(null);
  const [showManualCorrection, setShowManualCorrection] = useState(false);
  const [correctionForm, setCorrectionForm] = useState({
    invoiceNumber: '',
    sellerName: '',
    sellerSiren: '',
    sellerVat: '',
    buyerName: '',
    buyerSiren: '',
    buyerSiret: '',
    totalHt: 0,
    totalTva: 0,
    totalTtc: 0,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Saved Invoices state
  const [savedInvoices, setSavedInvoices] = useState<SavedInvoiceItem[]>([]);
  const [savedLoading, setSavedLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scoreFilter, setScoreFilter] = useState<'ALL' | 'COMPLIANT' | 'WARNING'>('ALL');

  // Batch state
  const [batchFiles, setBatchFiles] = useState<File[]>([]);
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchResults, setBatchResults] = useState<any | null>(null);
  const batchInputRef = useRef<HTMLInputElement>(null);

  // API Keys state
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([]);
  const [keysLoading, setKeysLoading] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);

  // Billing state
  const [billingLoading, setBillingLoading] = useState<string | null>(null);
  const [billingMsg, setBillingMsg] = useState<string | null>(null);
  const [billingError, setBillingError] = useState<string | null>(null);

  // Feedback / Recommendation modal state
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackTitle, setFeedbackTitle] = useState('');
  const [feedbackCategory, setFeedbackCategory] = useState<'FEATURE' | 'IMPROVEMENT' | 'BUG' | 'OTHER'>('FEATURE');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackSending, setFeedbackSending] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  useEffect(() => {
    fetchProfile();
    fetchSavedInvoices();
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('upgraded') === 'true') {
        setBillingMsg('Félicitations ! Votre abonnement est actif.');
      }
    }
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      if (!res.ok || !data.authenticated) {
        router.push('/auth/login');
        return;
      }
      setUser(data.user);
      if (data.user.plan !== 'FREE') {
        fetchApiKeys();
      }
    } catch (e) {
      router.push('/auth/login');
    } finally {
      setLoadingUser(false);
    }
  };

  const fetchSavedInvoices = async () => {
    setSavedLoading(true);
    try {
      const res = await fetch('/api/invoices');
      const data = await res.json();
      if (res.ok && data.invoices) {
        setSavedInvoices(data.invoices);
      }
    } catch (e) {
      // ignore
    } finally {
      setSavedLoading(false);
    }
  };

  const fetchApiKeys = async () => {
    setKeysLoading(true);
    try {
      const res = await fetch('/api/keys');
      const data = await res.json();
      if (res.ok && data.keys) {
        setApiKeys(data.keys);
      }
    } catch (e) {
      // ignore
    } finally {
      setKeysLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/me', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  // --- Audit Handlers ---
  const handleFileUpload = async (uploadedFile: File) => {
    setAuditLoading(true);
    setAuditError(null);
    setReport(null);
    setRepairSuccess(null);
    setSavedSuccessMsg(null);
    setFile(uploadedFile);

    const formData = new FormData();
    formData.append('file', uploadedFile);

    try {
      const res = await fetch('/api/validate', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur lors de l’audit.');
      setReport(data);
      if (data.invoiceData) {
        setCorrectionForm({
          invoiceNumber: data.invoiceData.invoiceNumber || '',
          sellerName: data.invoiceData.seller?.name || '',
          sellerSiren: data.invoiceData.seller?.siren || '',
          sellerVat: data.invoiceData.seller?.vatNumber || '',
          buyerName: data.invoiceData.buyer?.name || '',
          buyerSiren: data.invoiceData.buyer?.siren || '',
          buyerSiret: data.invoiceData.buyer?.siret || '',
          totalHt: data.invoiceData.totals?.lineTotalNet ?? 0,
          totalTva: data.invoiceData.totals?.taxTotal ?? 0,
          totalTtc: data.invoiceData.totals?.grandTotal ?? 0,
        });
      }
    } catch (err: any) {
      setAuditError(err.message || 'Impossible d’analyser le document.');
    } finally {
      setAuditLoading(false);
    }
  };

  const handleSampleTest = async (type: 'valid' | 'invalid') => {
    setAuditLoading(true);
    setAuditError(null);
    setReport(null);
    setRepairSuccess(null);
    setSavedSuccessMsg(null);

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
      setAuditError('Erreur lors du chargement de la facture de démonstration.');
      setAuditLoading(false);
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
      if (!res.ok) throw new Error(data.error || 'Échec de la réparation.');

      const blob = new Blob([data.xml], { type: 'application/xml' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `repaired-${report.fileName.replace(/\.pdf$/i, '.xml')}`;
      a.click();
      window.URL.revokeObjectURL(url);

      setRepairSuccess(
        `Document réparé ! ${data.repairsApplied.length} correction(s) appliquée(s). Fichier XML téléchargé.`
      );

      const repairedFile = new File([blob], a.download, { type: 'application/xml' });
      await handleFileUpload(repairedFile);
    } catch (err: any) {
      setAuditError(err.message || 'Erreur lors de la réparation.');
    } finally {
      setRepairing(false);
    }
  };

  const handleLoadSampleBatch = async () => {
    setBatchLoading(true);
    setBatchResults(null);
    try {
      const sampleNames = [
        '01_Facture_Cabinet_Dupont_Conforme.xml',
        '02_Facture_BioPharm_Sante_Conforme.xml',
        '03_Facture_NovaTech_SaaS_Conforme.xml',
        '04_Facture_Anomalie_TVA_A_Reparer.xml',
        '05_Facture_Logistique_Hybride_FacturX.pdf',
      ];

      const files: File[] = [];
      for (const name of sampleNames) {
        const res = await fetch(`/factures_de_test/${name}`);
        const blob = await res.blob();
        files.push(new File([blob], name, { type: name.endsWith('.pdf') ? 'application/pdf' : 'application/xml' }));
      }

      setBatchFiles(files);
      const formData = new FormData();
      files.forEach((f) => formData.append('files', f));
      formData.append('autoFix', 'true');

      const res = await fetch('/api/batch', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok || !data.results) {
        throw new Error(data.error || 'Erreur lors du traitement par lot.');
      }
      setBatchResults(data);
    } catch (err: any) {
      alert(err.message || 'Erreur lors du chargement du lot de démonstration.');
    } finally {
      setBatchLoading(false);
    }
  };

  // --- Save / Delete Invoice Handlers ---
  const handleSaveCurrentInvoice = async () => {
    if (!report?.invoiceData) return;
    setSavingInvoice(true);
    setSavedSuccessMsg(null);

    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: report.fileName,
          fileType: report.fileType,
          score: report.score,
          complianceLevel: report.complianceLevel,
          grandTotal: report.invoiceData.totals.grandTotal,
          currency: report.invoiceData.currency,
          xmlContent: report.invoiceData.rawXml,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur lors de la sauvegarde.');

      setSavedSuccessMsg('Facture sauvegardée avec succès dans votre espace !');
      fetchSavedInvoices();
    } catch (err: any) {
      alert(err.message || 'Erreur lors de la sauvegarde');
    } finally {
      setSavingInvoice(false);
    }
  };

  const handleDeleteSavedInvoice = async (invoiceId: string) => {
    if (!confirm('Supprimer définitivement cette facture de votre espace ?')) return;

    try {
      const res = await fetch(`/api/invoices?id=${invoiceId}`, { method: 'DELETE' });
      if (res.ok) {
        setSavedInvoices((prev) => prev.filter((inv) => inv.id !== invoiceId));
      }
    } catch (e) {
      // ignore
    }
  };

  const handleDownloadSavedInvoice = (inv: SavedInvoiceItem) => {
    if (!inv.xmlContent) {
      alert('Contenu XML non disponible pour le téléchargement.');
      return;
    }
    const blob = new Blob([inv.xmlContent], { type: 'application/xml' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = inv.fileName.endsWith('.xml') ? inv.fileName : `${inv.fileName}.xml`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleRepairSavedInvoice = async (inv: SavedInvoiceItem) => {
    if (!inv.xmlContent) {
      alert('Contenu XML non disponible pour la correction.');
      return;
    }
    setActiveTab('audit');
    const sampleFile = new File([inv.xmlContent], inv.fileName, { type: 'application/xml' });
    await handleFileUpload(sampleFile);
  };

  const handleDownloadCertificate = async (invReport?: any) => {
    const target = invReport || report;
    if (!target) return;
    try {
      const res = await fetch('/api/certificate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceNumber: target.invoiceData?.invoiceNumber || target.fileName || 'FA-2026',
          fileName: target.fileName,
          sellerName: target.invoiceData?.seller?.name || user?.companyName || 'Vendeur Certifié',
          sellerSiren: target.invoiceData?.seller?.siren || user?.siren || 'FR',
          buyerName: target.invoiceData?.buyer?.name || 'Client Destinataire',
          score: target.score,
          complianceLevel: target.complianceLevel,
          totalTtc: target.invoiceData?.totals?.grandTotal || 0,
          xmlContent: target.invoiceData?.rawXml || '',
        }),
      });
      if (!res.ok) throw new Error('Erreur génération certificat');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Certificat_Conformite_${target.fileName.replace(/\.xml|\.pdf/i, '')}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (e: any) {
      alert(e.message || 'Impossible de générer le certificat');
    }
  };

  const handleApplyManualCorrection = async () => {
    if (!report?.invoiceData) return;
    setRepairing(true);
    try {
      const updatedData = JSON.parse(JSON.stringify(report.invoiceData));
      updatedData.invoiceNumber = correctionForm.invoiceNumber;
      updatedData.seller.name = correctionForm.sellerName;
      updatedData.seller.siren = correctionForm.sellerSiren;
      updatedData.seller.vatNumber = correctionForm.sellerVat;
      updatedData.buyer.name = correctionForm.buyerName;
      updatedData.buyer.siren = correctionForm.buyerSiren;
      if (correctionForm.buyerSiret) updatedData.buyer.siret = correctionForm.buyerSiret;

      updatedData.totals.lineTotalNet = +correctionForm.totalHt;
      updatedData.totals.taxBasisTotal = +correctionForm.totalHt;
      updatedData.totals.taxTotal = +correctionForm.totalTva;
      updatedData.totals.grandTotal = +correctionForm.totalTtc;
      updatedData.totals.duePayableAmount = +correctionForm.totalTtc;

      const res = await fetch('/api/repair', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoiceData: updatedData }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur lors de la correction.');

      const blob = new Blob([data.xml], { type: 'application/xml' });
      const correctedFile = new File([blob], `corrige-${report.fileName.replace(/\.pdf$/i, '.xml')}`, {
        type: 'application/xml',
      });
      await handleFileUpload(correctedFile);
      setRepairSuccess('Facture corrigée et réévaluée avec succès ! Score mis à jour.');
      setShowManualCorrection(false);
    } catch (err: any) {
      alert(err.message || 'Erreur lors de la correction');
    } finally {
      setRepairing(false);
    }
  };

  const filteredSavedInvoices = savedInvoices.filter((inv) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      inv.fileName?.toLowerCase().includes(q) ||
      inv.id?.toLowerCase().includes(q) ||
      inv.complianceLevel?.toLowerCase().includes(q);

    const matchesScore =
      scoreFilter === 'ALL' ||
      (scoreFilter === 'COMPLIANT' && inv.score >= 90) ||
      (scoreFilter === 'WARNING' && inv.score < 90);

    return matchesSearch && matchesScore;
  });

  const exportSavedInvoicesToCsv = () => {
    if (!savedInvoices || savedInvoices.length === 0) return;

    const headers = [
      'Identifiant',
      'Nom de fichier',
      'Format',
      'Score (/100)',
      'Niveau de conformite',
      'Montant Total TTC',
      'Devise',
      'Date archivage',
    ];

    const rows = filteredSavedInvoices.map((inv) => [
      inv.id,
      `"${(inv.fileName || '').replace(/"/g, '""')}"`,
      inv.fileType || 'XML',
      inv.score ?? 0,
      `"${inv.complianceLevel || 'CONFORME'}"`,
      (inv.grandTotal ?? 0).toFixed(2),
      inv.currency || 'EUR',
      inv.createdAt ? new Date(inv.createdAt).toISOString() : '',
    ]);

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r: any[]) => r.join(';'))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `facturx_grand_livre_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const exportBatchToCsv = () => {
    if (!batchResults || !Array.isArray(batchResults.results)) return;

    const headers = [
      'Nom de fichier',
      'Statut',
      'Score (/100)',
      'Conformite',
      'Nombre anomalies',
      'Reparations appliquees',
    ];

    const rows = batchResults.results.map((res: any) => [
      `"${(res.fileName || '').replace(/"/g, '""')}"`,
      res.isValid ? 'CONFORME' : 'ANOMALIES',
      res.score ?? 0,
      `"${res.complianceLevel || ''}"`,
      res.errors?.length || 0,
      res.repairsCount || 0,
    ]);

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r: any[]) => r.join(';'))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `facturx_audit_lot_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  // --- API Key Handlers ---
  const handleCreateApiKey = async () => {
    setKeyError(null);
    try {
      const res = await fetch('/api/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newKeyName || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur lors de la création de la clé.');

      setNewlyCreatedKey(data.apiKey);
      setNewKeyName('');
      fetchApiKeys();
    } catch (err: any) {
      setKeyError(err.message);
    }
  };

  const handleDeleteApiKey = async (keyId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir révoquer cette clé API ?')) return;
    try {
      await fetch(`/api/keys?id=${keyId}`, { method: 'DELETE' });
      fetchApiKeys();
    } catch (e) {
      // ignore
    }
  };

  // --- Billing Checkout ---
  const handleCheckout = async (targetPlan: 'PRO' | 'CABINET') => {
    setBillingLoading(targetPlan);
    setBillingError(null);
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: targetPlan }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur de paiement.');

      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err: any) {
      setBillingError(err.message || 'Erreur lors de la redirection vers Stripe.');
      setBillingLoading(null);
    }
  };

  const handlePortal = async () => {
    setBillingLoading('PORTAL');
    setBillingError(null);
    try {
      const res = await fetch('/api/billing/portal', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur portail Stripe.');
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err: any) {
      setBillingError('Le portail de facturation Stripe (reçus fiscaux, carte bancaire) s’activera automatiquement dès votre premier prélèvement Stripe.');
      setBillingLoading(null);
    }
  };

  const handleSendFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackTitle.trim() || !feedbackMessage.trim()) return;
    setFeedbackSending(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: feedbackTitle,
          category: feedbackCategory,
          message: feedbackMessage,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Erreur lors de l’envoi');
      }
      setFeedbackSuccess(true);
      setTimeout(() => {
        setShowFeedbackModal(false);
        setFeedbackSuccess(false);
        setFeedbackTitle('');
        setFeedbackMessage('');
      }, 1500);
    } catch (err: any) {
      alert(err.message || 'Erreur lors de l’envoi de votre recommandation.');
    } finally {
      setFeedbackSending(false);
    }
  };

  const handleExportRgpdData = async () => {
    try {
      const res = await fetch('/api/auth/me?export=true');
      if (!res.ok) throw new Error('Erreur lors de l’export');
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `facturx_rgpd_export_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (e: any) {
      alert(e.message || 'Impossible d’exporter vos données.');
    }
  };

  const handleDeleteAccountRgpd = async () => {
    const confirmation = prompt(
      'ATTENTION : Cette action est irréversible (Conformité RGPD Art. 17).\nToutes vos factures, clés API et données d’audit seront définitivement supprimées.\n\nPour confirmer, tapez "SUPPRIMER" ci-dessous :'
    );
    if (confirmation !== 'SUPPRIMER') return;

    try {
      const res = await fetch('/api/auth/me', { method: 'DELETE' });
      if (!res.ok) throw new Error('Erreur lors de la suppression du compte');
      alert('Votre compte a été supprimé conformément au RGPD. Vous allez être redirigé vers l’accueil.');
      window.location.href = '/';
    } catch (e: any) {
      alert(e.message || 'Erreur lors de la suppression.');
    }
  };

  if (loadingUser || !user) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
        <div className="p-3 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl animate-pulse">
          <ShieldCheck className="w-8 h-8 text-white" />
        </div>
        <div className="flex items-center space-x-2 text-slate-400 text-sm font-medium">
          <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
          <span>Vérification sécurisée de la session...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link href="/dashboard" className="flex items-center space-x-2">
              <div className="p-2 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl text-slate-950">
                <ShieldCheck className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold text-white">FacturX</span>
              <span className="text-lg font-light text-emerald-400">Guard</span>
            </Link>
            <span className="text-slate-600">|</span>
            <span className="text-xs text-slate-400 font-medium truncate max-w-xs sm:max-w-md">
              {user?.companyName} ({user?.email})
            </span>
            <Link
              href="/"
              className="text-[11px] text-slate-500 hover:text-slate-300 ml-2 border border-slate-800 px-2 py-0.5 rounded transition hidden sm:inline-block"
            >
              Voir site public
            </Link>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setShowFeedbackModal(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/30 transition cursor-pointer"
              title="Donnez votre avis ou demandez une fonctionnalité"
            >
              <Lightbulb className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Suggérer une idée</span>
            </button>

            {(user?.role === 'ADMIN' || user?.email?.includes('admin') || user?.email?.includes('chazal')) && (
              <Link
                href="/admin"
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 text-xs font-bold border border-purple-500/40 transition"
              >
                <span>🛡️ Cockpit Admin</span>
              </Link>
            )}

            <span
              className={`text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                user?.plan === 'CABINET'
                  ? 'bg-teal-500/10 text-teal-400 border-teal-500/30'
                  : user?.plan === 'PRO'
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              {user?.plan === 'CABINET'
                ? 'Pack Cabinet Expert'
                : user?.plan === 'PRO'
                ? 'Pack PME Pro'
                : 'Compte Découverte'}
            </span>

            <button
              onClick={handleLogout}
              className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              title="Déconnexion"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs text-slate-400 uppercase font-semibold">Factures Analysées</span>
              <div className="text-2xl font-black text-white">{user?.auditsCount || 1}</div>
              <p className="text-[11px] text-emerald-400">Audits illimités actifs</p>
            </div>
            <div className="p-3 bg-slate-800/80 rounded-xl text-emerald-400">
              <FileCheck className="w-6 h-6" />
            </div>
          </div>

          <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs text-slate-400 uppercase font-semibold">Factures Sauvegardées</span>
              <div className="text-2xl font-black text-emerald-400">{savedInvoices.length}</div>
              <p className="text-[11px] text-slate-400">Stockage sécurisé</p>
            </div>
            <div className="p-3 bg-slate-800/80 rounded-xl text-teal-400">
              <FolderArchive className="w-6 h-6" />
            </div>
          </div>

          <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs text-slate-400 uppercase font-semibold">Réforme DGFiP 2026</span>
              <div className="text-2xl font-black text-white">Prêt</div>
              <p className="text-[11px] text-slate-400">Rejets PDP prévenus</p>
            </div>
            <div className="p-3 bg-slate-800/80 rounded-xl text-emerald-400">
              <Sparkles className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Upgrade Banner Notice */}
        {billingMsg && (
          <div className="p-4 bg-emerald-950/50 border border-emerald-500/40 rounded-xl flex items-center justify-between text-emerald-200 text-sm">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <span>{billingMsg}</span>
            </div>
            <button onClick={() => setBillingMsg(null)} className="text-xs text-slate-400 hover:text-white">
              Fermer
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center space-x-2 border-b border-slate-800 pb-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer flex-shrink-0 ${
              activeTab === 'audit'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Audit & Auto-Réparation</span>
          </button>
          <button
            onClick={() => setActiveTab('saved')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer flex-shrink-0 ${
              activeTab === 'saved'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>Mes Factures Sauvegardées ({savedInvoices.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('batch')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer flex-shrink-0 ${
              activeTab === 'batch'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Audit par Lot (Batch)</span>
          </button>
          <button
            onClick={() => setActiveTab('keys')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer flex-shrink-0 ${
              activeTab === 'keys'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Key className="w-4 h-4" />
            <span>Clés API B2B & Connecteurs</span>
          </button>
          <button
            onClick={() => setActiveTab('billing')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 cursor-pointer flex-shrink-0 ${
              activeTab === 'billing'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Abonnement & Paiement Stripe</span>
          </button>
        </div>

        {/* TAB 1: AUDIT & AUTO-REPAIR */}
        {activeTab === 'audit' && (
          <div className="space-y-6">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  handleFileUpload(e.dataTransfer.files[0]);
                }
              }}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-2xl p-8 text-center cursor-pointer bg-slate-900/40 hover:bg-slate-900/70 transition duration-200"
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
              <div className="flex flex-col items-center justify-center space-y-3">
                <div className="p-3 bg-slate-800 rounded-full text-slate-400">
                  <UploadCloud className="w-8 h-8 text-emerald-400" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-semibold text-white">
                    Glissez votre facture Factur-X (PDF ou XML) pour audit instantané
                  </p>
                  <p className="text-xs text-slate-400">
                    Contrôle automatique : EN 16931, DGFiP, TVA FR modulo 97, SIREN/SIRET Luhn
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Demo Test Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3 p-4 bg-slate-900/40 border border-slate-800 rounded-xl">
              <span className="text-xs text-slate-400 font-semibold">Tester immédiatement sans fichier :</span>
              <button
                type="button"
                onClick={() => handleSampleTest('valid')}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-emerald-400 font-semibold transition cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Facture conforme EN 16931</span>
              </button>
              <button
                type="button"
                onClick={() => handleSampleTest('invalid')}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-rose-400 font-semibold transition cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Facture avec anomalies (Erreurs TVA + Totaux)</span>
              </button>
            </div>

            {auditLoading && (
              <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-center space-x-3 text-slate-300">
                <RefreshCw className="w-5 h-5 text-emerald-400 animate-spin" />
                <span className="text-sm font-medium">Contrôle de conformité et calculs en cours...</span>
              </div>
            )}

            {auditError && (
              <div className="p-4 bg-rose-950/40 border border-rose-800/60 rounded-xl flex items-start space-x-3 text-rose-200">
                <ShieldAlert className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs">{auditError}</p>
              </div>
            )}

            {repairSuccess && (
              <div className="p-4 bg-emerald-950/40 border border-emerald-800/60 rounded-xl flex items-start space-x-3 text-emerald-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs">{repairSuccess}</p>
              </div>
            )}

            {savedSuccessMsg && (
              <div className="p-4 bg-teal-950/40 border border-teal-800/60 rounded-xl flex items-start space-x-3 text-teal-200">
                <Bookmark className="w-5 h-5 text-teal-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs">{savedSuccessMsg}</p>
              </div>
            )}

            {report && (
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                  <div>
                    <h3 className="text-xl font-bold text-white flex items-center space-x-2">
                      <span>{report.fileName}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        Profil {report.profileDetected}
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      Analysé à {new Date(report.validatedAt).toLocaleTimeString('fr-FR')} • Format :{' '}
                      {report.fileType}
                    </p>
                  </div>

                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <div className="text-xs text-slate-400 uppercase font-bold">Score</div>
                      <div
                        className={`text-2xl font-black ${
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
                      className={`px-3 py-1.5 rounded-lg border font-bold text-xs flex items-center space-x-2 ${
                        report.complianceLevel === 'TOTALEMENT_CONFORME'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          : report.complianceLevel === 'CONFORME_AVEC_RESERVES'
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                      }`}
                    >
                      <span>{report.complianceLevel.replace(/_/g, ' ')}</span>
                    </div>
                  </div>
                </div>

                {/* Save & Auto-repair Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-950/70 border border-slate-800 rounded-xl">
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={handleSaveCurrentInvoice}
                      disabled={savingInvoice}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {savingInvoice ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5 text-teal-400" />
                      )}
                      <span>Sauvegarder dans mon espace</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {report.score >= 80 && (
                      <button
                        type="button"
                        onClick={() => handleDownloadCertificate()}
                        className="px-4 py-2 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 font-bold text-xs transition flex items-center space-x-1.5 cursor-pointer"
                        title="Télécharger l'attestation officielle d'audit DGFiP 2026"
                      >
                        <FileCheck className="w-3.5 h-3.5 text-teal-400" />
                        <span>Certificat de Conformité (PDF)</span>
                      </button>
                    )}

                    {(!report.isValid || report.score < 100 || report.stats.autoFixableCount > 0) && (
                      <button
                        onClick={handleAutoRepair}
                        disabled={repairing}
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md transition flex items-center space-x-1.5 cursor-pointer disabled:opacity-50 flex-shrink-0"
                      >
                        {repairing ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Wrench className="w-3.5 h-3.5" />
                        )}
                        <span>Auto-Réparer en 1 clic</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowManualCorrection(!showManualCorrection)}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 font-bold text-xs transition flex items-center space-x-1.5 cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5 text-amber-400" />
                      <span>{showManualCorrection ? 'Masquer le studio' : 'Studio de Correction Manuelle'}</span>
                    </button>
                  </div>
                </div>

                {/* Studio de Correction Manuelle */}
                {showManualCorrection && (
                  <div className="p-5 bg-slate-950/90 border border-amber-500/40 rounded-2xl space-y-4 shadow-xl">
                    <div className="border-b border-slate-800 pb-3">
                      <h4 className="text-sm font-bold text-amber-300 flex items-center space-x-2">
                        <Wrench className="w-4 h-4 text-amber-400" />
                        <span>Studio de Correction Manuelle & Fiscale</span>
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Ajustez directement les mentions légales, identifiants SIREN et montants pour recalculer une facture 100% conforme.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="space-y-1">
                        <label className="text-slate-400 font-medium">Numéro de facture</label>
                        <input
                          type="text"
                          value={correctionForm.invoiceNumber}
                          onChange={(e) => setCorrectionForm({ ...correctionForm, invoiceNumber: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-slate-400 font-medium">SIREN Vendeur</label>
                        <input
                          type="text"
                          value={correctionForm.sellerSiren}
                          onChange={(e) => setCorrectionForm({ ...correctionForm, sellerSiren: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-slate-400 font-medium">N° TVA Intracommunautaire Vendeur</label>
                        <input
                          type="text"
                          value={correctionForm.sellerVat}
                          onChange={(e) => setCorrectionForm({ ...correctionForm, sellerVat: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-slate-400 font-medium">Dénomination Client</label>
                        <input
                          type="text"
                          value={correctionForm.buyerName}
                          onChange={(e) => setCorrectionForm({ ...correctionForm, buyerName: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-slate-400 font-medium">SIREN Client</label>
                        <input
                          type="text"
                          value={correctionForm.buyerSiren}
                          onChange={(e) => setCorrectionForm({ ...correctionForm, buyerSiren: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-slate-400 font-medium">SIRET Client (Chorus Pro / 14 chiffres)</label>
                        <input
                          type="text"
                          value={correctionForm.buyerSiret}
                          onChange={(e) => setCorrectionForm({ ...correctionForm, buyerSiret: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-slate-400 font-medium">Total HT (€)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={correctionForm.totalHt}
                          onChange={(e) => {
                            const ht = +e.target.value;
                            const tva = +(ht * 0.2).toFixed(2);
                            setCorrectionForm({ ...correctionForm, totalHt: ht, totalTva: tva, totalTtc: +(ht + tva).toFixed(2) });
                          }}
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-slate-400 font-medium">Total TVA (€)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={correctionForm.totalTva}
                          onChange={(e) => {
                            const tva = +e.target.value;
                            setCorrectionForm({ ...correctionForm, totalTva: tva, totalTtc: +(correctionForm.totalHt + tva).toFixed(2) });
                          }}
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div className="space-y-1 md:col-span-2">
                        <label className="text-slate-400 font-medium">Total TTC (€)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={correctionForm.totalTtc}
                          onChange={(e) => setCorrectionForm({ ...correctionForm, totalTtc: +e.target.value })}
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white font-bold text-emerald-400 focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={handleApplyManualCorrection}
                        disabled={repairing}
                        className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg transition flex items-center space-x-2 cursor-pointer disabled:opacity-50"
                      >
                        <Check className="w-4 h-4" />
                        <span>{repairing ? 'Correction en cours...' : 'Appliquer les corrections & Régénérer Factur-X'}</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Détail des vérifications ({report.issues.length})
                  </h4>
                  {report.issues.length === 0 ? (
                    <div className="p-4 bg-emerald-950/20 border border-emerald-500/20 rounded-xl text-center text-xs text-emerald-300 font-semibold">
                      Facture 100% conforme. Aucun risque de rejet DGFiP / PDP.
                    </div>
                  ) : (
                    report.issues.map((i) => (
                      <div
                        key={i.id}
                        className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-start justify-between text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <span className="font-mono font-bold text-[10px] px-1 py-0.5 bg-slate-800 rounded">
                              {i.ruleCode}
                            </span>
                            <span className="text-slate-400 font-medium uppercase text-[10px]">
                              {i.category}
                            </span>
                          </div>
                          <p className="text-slate-200 font-medium">{i.message}</p>
                          {i.fixSuggestion && (
                            <p className="text-emerald-400 text-[11px]">Suggestion : {i.fixSuggestion}</p>
                          )}
                        </div>
                        {i.autoFixable && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold uppercase">
                            Auto-Fix
                          </span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB SAVED INVOICES */}
        {activeTab === 'saved' && (
          <div className="space-y-6">
            <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-white">Vos factures archivées & conformes</h3>
                  <p className="text-xs text-slate-400">
                    Stockage sécurisé conforme RGPD. Vous pouvez télécharger ou exporter vos factures à tout moment.
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  {savedInvoices.length > 0 && (
                    <button
                      onClick={exportSavedInvoicesToCsv}
                      className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition cursor-pointer"
                      title="Télécharger l'historique complet au format CSV / Excel"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Export Grand Livre (.CSV)</span>
                    </button>
                  )}
                  <button
                    onClick={fetchSavedInvoices}
                    className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
                    title="Actualiser la liste"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {savedInvoices.length > 0 && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Rechercher par nom de fichier, numéro ou statut..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="flex items-center space-x-1.5 text-xs">
                    <span className="text-slate-500 text-[11px] mr-1 flex items-center">
                      <Filter className="w-3 h-3 mr-1" /> Filtre :
                    </span>
                    <button
                      onClick={() => setScoreFilter('ALL')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                        scoreFilter === 'ALL'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      Toutes ({savedInvoices.length})
                    </button>
                    <button
                      onClick={() => setScoreFilter('COMPLIANT')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                        scoreFilter === 'COMPLIANT'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      Conformes ({savedInvoices.filter((i) => i.score >= 90).length})
                    </button>
                    <button
                      onClick={() => setScoreFilter('WARNING')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                        scoreFilter === 'WARNING'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      À corriger ({savedInvoices.filter((i) => i.score < 90).length})
                    </button>
                  </div>
                </div>
              )}

              {savedLoading ? (
                <div className="p-8 text-center text-xs text-slate-400 flex items-center justify-center space-x-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
                  <span>Chargement de vos archives...</span>
                </div>
              ) : savedInvoices.length === 0 ? (
                <div className="p-10 border border-slate-800/80 rounded-xl text-center space-y-3 bg-slate-950/40">
                  <Bookmark className="w-10 h-10 text-slate-600 mx-auto" />
                  <p className="text-sm font-semibold text-slate-300">Aucune facture sauvegardée pour l'instant</p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Après avoir audité ou auto-réparé une facture dans l'onglet « Audit », cliquez sur « Sauvegarder dans mon espace » pour la conserver ici.
                  </p>
                  <button
                    onClick={() => setActiveTab('audit')}
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl transition cursor-pointer"
                  >
                    Lancer un audit
                  </button>
                </div>
              ) : filteredSavedInvoices.length === 0 ? (
                <div className="p-8 border border-slate-800/60 rounded-xl text-center space-y-2 bg-slate-950/30">
                  <p className="text-xs text-slate-400">Aucune facture ne correspond à vos filtres actuels.</p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setScoreFilter('ALL');
                    }}
                    className="text-xs text-emerald-400 hover:underline cursor-pointer"
                  >
                    Réinitialiser les filtres
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredSavedInvoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-4 bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs transition"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-white text-sm">{inv.fileName}</span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              inv.score >= 90
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            Score : {inv.score}/100
                          </span>
                        </div>
                        <div className="flex items-center space-x-3 text-slate-400 text-[11px]">
                          <span>Format : {inv.fileType || 'XML'}</span>
                          <span>• Montant : {(inv.grandTotal ?? 0).toFixed(2)} {inv.currency || 'EUR'} TTC</span>
                          <span>• Enregistrée le : {inv.createdAt ? new Date(inv.createdAt).toLocaleString('fr-FR') : 'Date inconnue'}</span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 flex-shrink-0">
                        {inv.xmlContent && inv.score < 90 && (
                          <button
                            onClick={() => handleRepairSavedInvoice(inv)}
                            className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold rounded-lg flex items-center space-x-1.5 transition cursor-pointer"
                            title="Corriger les non-conformités de cette facture dans le studio"
                          >
                            <Wrench className="w-3.5 h-3.5" />
                            <span>Corriger la facture</span>
                          </button>
                        )}
                        {inv.xmlContent && (
                          <button
                            onClick={() => handleDownloadSavedInvoice(inv)}
                            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-emerald-400 font-semibold rounded-lg flex items-center space-x-1.5 transition cursor-pointer"
                            title="Télécharger le fichier conforme"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Télécharger</span>
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteSavedInvoice(inv.id)}
                          className="p-2 bg-slate-900 hover:bg-rose-950 text-slate-500 hover:text-rose-400 border border-slate-800 hover:border-rose-900/40 rounded-lg transition cursor-pointer"
                          title="Supprimer définitivement"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB BATCH AUDIT */}
        {activeTab === 'batch' && (
          <div className="space-y-6">
            {/* Quick Demo Batch Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-slate-900/70 border border-slate-800 rounded-2xl">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-teal-500/10 text-teal-400 rounded-xl">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Tester l'audit par lot en 1 clic</h4>
                  <p className="text-xs text-slate-400">
                    Charge 5 factures de test (4 XML dont 1 avec anomalie de TVA, et 1 PDF hybride).
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleLoadSampleBatch}
                  disabled={batchLoading}
                  className="px-4 py-2.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center space-x-2 transition cursor-pointer w-full sm:w-auto disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{batchLoading ? 'Analyse du lot en cours...' : 'Lancer le lot de 5 factures test'}</span>
                </button>
                <a
                  href="/factures_de_test.zip"
                  download="factures_de_test.zip"
                  className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-semibold text-xs rounded-xl flex items-center justify-center space-x-1.5 transition whitespace-nowrap"
                  title="Télécharger les 5 fichiers sur votre PC"
                >
                  <Download className="w-4 h-4" />
                  <span>Télécharger ZIP (5 factures)</span>
                </a>
              </div>
            </div>

            <div
              onClick={() => batchInputRef.current?.click()}
              className="border-2 border-dashed border-slate-700 hover:border-teal-500 rounded-2xl p-8 text-center cursor-pointer bg-slate-900/40 hover:bg-slate-900/70 transition"
            >
              <input
                type="file"
                multiple
                ref={batchInputRef}
                onChange={async (e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    const selected = Array.from(e.target.files);
                    setBatchFiles(selected);
                    setBatchLoading(true);
                    setBatchResults(null);
                    const formData = new FormData();
                    selected.forEach((f) => formData.append('files', f));
                    formData.append('autoFix', 'true');
                    try {
                      const res = await fetch('/api/batch', { method: 'POST', body: formData });
                      const data = await res.json();
                      if (res.ok && data.results) {
                        setBatchResults(data);
                      } else {
                        alert(data.error || 'Erreur lors de l’audit par lot.');
                      }
                    } catch (err: any) {
                      alert(err.message || 'Erreur de connexion.');
                    } finally {
                      setBatchLoading(false);
                    }
                  }
                }}
                accept=".pdf,.xml"
                className="hidden"
              />
              <div className="flex flex-col items-center justify-center space-y-3">
                <div className="p-3 bg-slate-800 rounded-full text-teal-400">
                  <FileText className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-semibold text-white">
                    Sélectionnez plusieurs factures (PDF / XML) pour un audit groupé
                  </p>
                  <p className="text-xs text-slate-400">
                    Idéal pour les cabinets comptables : analyse simultanée et auto-réparation groupée.
                  </p>
                </div>
              </div>
            </div>

            {batchLoading && (
              <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-center space-x-3 text-slate-300">
                <RefreshCw className="w-5 h-5 text-teal-400 animate-spin" />
                <span className="text-sm font-medium">Traitement par lot en cours ({batchFiles.length} factures)...</span>
              </div>
            )}

            {batchResults && Array.isArray(batchResults.results) && (
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-3">
                  <div>
                    <h3 className="text-xl font-bold text-white">Rapport global du lot</h3>
                    <p className="text-xs text-slate-400">
                      {batchResults.filesProcessed} document(s) audité(s) • Moyenne de conformité : {batchResults.averageScore}/100
                    </p>
                  </div>
                  <div className="flex items-center space-x-4">
                    <button
                      type="button"
                      onClick={exportBatchToCsv}
                      className="px-3 py-1.5 bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition cursor-pointer"
                      title="Télécharger la synthèse du lot au format CSV"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Export Synthèse (.CSV)</span>
                    </button>
                    <div className="text-right border-l border-slate-800 pl-4">
                      <span className="text-xs text-slate-400 uppercase font-bold">Erreurs</span>
                      <div className="text-xl font-black text-rose-400">{batchResults.totalErrors}</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  {batchResults.results.map((r: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between text-xs"
                    >
                      <div className="space-y-0.5">
                        <span className="font-bold text-white">{r.fileName}</span>
                        <div className="flex items-center space-x-2 text-slate-400 text-[11px]">
                          <span>Score : {r.score}/100</span>
                          <span>• {r.complianceLevel}</span>
                          {r.repairsCount > 0 && <span className="text-emerald-400 font-bold">• {r.repairsCount} auto-fix</span>}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-1 rounded text-[10px] font-bold ${
                          r.isValid ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {r.isValid ? 'VALIDE' : 'À CORRIGER'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: API KEYS & CONNECTORS */}
        {activeTab === 'keys' && (
          <div className="space-y-6">
            <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-4">
              <h3 className="text-lg font-bold text-white">Générer une clé API sécurisée</h3>
              <p className="text-xs text-slate-400">
                Connectez vos logiciels de facturation (Pennylane, Sage, Cegid) directement à FacturX Guard.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  placeholder="Nom de la clé (ex: Connecteur Pennylane)"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={handleCreateApiKey}
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center space-x-1.5 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Générer la clé</span>
                </button>
              </div>

              {keyError && <p className="text-xs text-rose-400">{keyError}</p>}

              {newlyCreatedKey && (
                <div className="p-4 bg-emerald-950/60 border border-emerald-500/50 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-300">
                      Nouvelle clé d'API générée :
                    </span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(newlyCreatedKey);
                        setCopiedKey(true);
                        setTimeout(() => setCopiedKey(false), 2500);
                      }}
                      className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg text-xs font-bold flex items-center space-x-1 cursor-pointer"
                    >
                      {copiedKey ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey ? 'Copié !' : 'Copier'}</span>
                    </button>
                  </div>
                  <div className="font-mono text-xs text-emerald-200 bg-black/60 p-2.5 rounded-lg break-all select-all">
                    {newlyCreatedKey}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Conservez cette clé en lieu sûr. Elle ne sera plus affichée.
                  </p>
                </div>
              )}
            </div>

            <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-4">
              <h4 className="text-base font-bold text-white">Vos clés d'API actives</h4>
              {keysLoading ? (
                <p className="text-xs text-slate-400">Chargement...</p>
              ) : apiKeys.length === 0 ? (
                <p className="text-xs text-slate-400">Aucune clé active pour le moment.</p>
              ) : (
                <div className="space-y-3">
                  {apiKeys.map((k) => (
                    <div
                      key={k.id}
                      className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between text-xs"
                    >
                      <div className="space-y-0.5">
                        <span className="font-bold text-white">{k.name}</span>
                        <div className="flex items-center space-x-3 text-slate-400 text-[11px]">
                          <span className="font-mono text-emerald-400">{k.prefix}</span>
                          <span>• Requêtes : {k.requestCount}</span>
                          <span>• Créée le : {new Date(k.createdAt).toLocaleDateString('fr-FR')}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteApiKey(k.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-400 transition cursor-pointer"
                        title="Révoquer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-3">
              <div className="flex items-center space-x-2 text-xs font-bold text-slate-300">
                <Code2 className="w-4 h-4 text-emerald-400" />
                <span>Exemple d'appel cURL B2B</span>
              </div>
              <pre className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-slate-300 overflow-x-auto">
{`curl -X POST https://facturx-guard.vercel.app/api/v1/validate \\
  -H "Authorization: Bearer fx_live_votre_cle" \\
  -F "file=@facture.pdf"`}
              </pre>
            </div>
          </div>
        )}

        {/* TAB 3: BILLING & SUBSCRIPTIONS */}
        {activeTab === 'billing' && (
          <div className="space-y-8">
            <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-white">Statut de votre abonnement</h3>
                <p className="text-xs text-slate-400">
                  Forfait actuel :{' '}
                  <span className="font-bold text-emerald-400">
                    {user?.plan === 'CABINET'
                      ? 'Pack Cabinet Expert (249 € / mois)'
                      : user?.plan === 'PRO'
                      ? 'Pack PME Pro (99 € / mois)'
                      : 'Compte Découverte (Gratuit)'}
                  </span>{' '}
                  • Facturation mensuelle sécurisée Stripe
                </p>
              </div>

              {user?.plan !== 'FREE' ? (
                <div className="flex items-center space-x-3">
                  <span className="px-3 py-1 text-xs font-bold rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center space-x-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Abonnement Actif</span>
                  </span>
                  <button
                    onClick={handlePortal}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-semibold transition cursor-pointer"
                  >
                    Gérer sur Stripe Portal
                  </button>
                </div>
              ) : (
                <span className="px-3 py-1 text-xs font-bold rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                  Version Gratuite
                </span>
              )}
            </div>

            {billingError && (
              <div className="p-4 bg-rose-950/40 border border-rose-800/60 rounded-xl text-rose-300 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{billingError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Pro PME */}
              <div
                className={`p-6 rounded-2xl border flex flex-col justify-between space-y-6 ${
                  user?.plan === 'PRO'
                    ? 'border-emerald-500/50 bg-emerald-950/10 shadow-lg shadow-emerald-900/10'
                    : 'border-slate-800 bg-slate-900/50'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                      PME & Entreprise
                    </span>
                    {user?.plan === 'PRO' && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase">
                        Votre forfait actuel
                      </span>
                    )}
                    {user?.plan === 'CABINET' && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700 uppercase">
                        Inclus dans Cabinet
                      </span>
                    )}
                  </div>
                  <div className="text-3xl font-black text-white">
                    99 € <span className="text-sm font-normal text-slate-400">/ mois</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Audits et réparations illimités pour votre entreprise.
                  </p>
                  <ul className="text-xs text-slate-300 space-y-2">
                    <li className="flex items-center space-x-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Audits et auto-réparations illimités</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Clés d'API B2B incluses</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Support prioritaire</span>
                    </li>
                  </ul>
                </div>

                {user?.plan === 'PRO' ? (
                  <div className="w-full py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-bold text-xs flex items-center justify-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Forfait Actif</span>
                  </div>
                ) : user?.plan === 'CABINET' ? (
                  <div className="w-full py-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 font-medium text-xs text-center">
                    ✓ Inclus dans votre Pack Cabinet Expert
                  </div>
                ) : (
                  <button
                    onClick={() => handleCheckout('PRO')}
                    disabled={!!billingLoading}
                    className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition cursor-pointer flex items-center justify-center space-x-2 disabled:opacity-50"
                  >
                    {billingLoading === 'PRO' ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <CreditCard className="w-4 h-4" />
                    )}
                    <span>
                      {billingLoading === 'PRO'
                        ? 'Ouverture de Stripe Checkout...'
                        : 'Passer au Pack PME Pro (99 € / mois)'}
                    </span>
                  </button>
                )}
              </div>

              {/* Cabinet Expert */}
              <div
                className={`p-6 rounded-2xl border flex flex-col justify-between space-y-6 ${
                  user?.plan === 'CABINET'
                    ? 'border-teal-500/50 bg-teal-950/10 shadow-lg shadow-teal-900/10'
                    : 'border-slate-800 bg-slate-900/50'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-teal-400">
                      Cabinets Comptables & PDP
                    </span>
                    {user?.plan === 'CABINET' && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-black bg-teal-500/20 text-teal-300 border border-teal-500/30 uppercase">
                        Votre forfait actuel
                      </span>
                    )}
                  </div>
                  <div className="text-3xl font-black text-white">
                    249 € <span className="text-sm font-normal text-slate-400">/ mois</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Multi-dossiers clients et intégrations API illimitées.
                  </p>
                  <ul className="text-xs text-slate-300 space-y-2">
                    <li className="flex items-center space-x-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                      <span>Multi-dossiers clients illimité</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                      <span>Haute cadence API & Webhooks</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                      <span>Traitement par lots (Batch)</span>
                    </li>
                  </ul>
                </div>

                {user?.plan === 'CABINET' ? (
                  <div className="w-full py-3 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-300 font-bold text-xs flex items-center justify-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-400" />
                    <span>Forfait Actif (Cabinet Expert)</span>
                  </div>
                ) : (
                  <button
                    onClick={() => handleCheckout('CABINET')}
                    disabled={!!billingLoading}
                    className="w-full py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition cursor-pointer flex items-center justify-center space-x-2 disabled:opacity-50"
                  >
                    {billingLoading === 'CABINET' ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <CreditCard className="w-4 h-4" />
                    )}
                    <span>
                      {billingLoading === 'CABINET'
                        ? 'Ouverture de Stripe Checkout...'
                        : user?.plan === 'PRO'
                        ? 'Surclasser vers Cabinet Expert (249 € / mois)'
                        : 'Passer au Pack Cabinet (249 € / mois)'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* RGPD & Data Rights Section */}
            <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Gestion de vos données personnelles & RGPD</h4>
                    <p className="text-xs text-slate-400">Vos droits garantis par le Règlement Européen UE 2016/679</p>
                  </div>
                </div>
                <Link
                  href="/rgpd"
                  target="_blank"
                  className="text-xs text-emerald-400 hover:underline flex items-center space-x-1"
                >
                  <span>Lire la politique complète</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-950 border border-slate-800/80 rounded-xl space-y-3">
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-white flex items-center space-x-1.5">
                      <Download className="w-4 h-4 text-emerald-400" />
                      <span>Portabilité des données (Art. 20)</span>
                    </span>
                    <p className="text-[11px] text-slate-400">
                      Téléchargez une copie intégrale de vos informations de compte, factures et clés API au format JSON structuré.
                    </p>
                  </div>
                  <button
                    onClick={handleExportRgpdData}
                    className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition flex items-center space-x-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Exporter mes données JSON</span>
                  </button>
                </div>

                <div className="p-4 bg-slate-950 border border-slate-800/80 rounded-xl space-y-3">
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-rose-300 flex items-center space-x-1.5">
                      <Trash2 className="w-4 h-4 text-rose-400" />
                      <span>Droit à l'effacement (Art. 17)</span>
                    </span>
                    <p className="text-[11px] text-slate-400">
                      Supprimez définitivement votre compte, vos factures sauvegardées et toutes vos données associées de nos serveurs.
                    </p>
                  </div>
                  <button
                    onClick={handleDeleteAccountRgpd}
                    className="px-3.5 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-semibold transition flex items-center space-x-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Supprimer mon compte définitivement</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Feedback / Recommendation Modal */}
        {showFeedbackModal && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
              <button
                onClick={() => setShowFeedbackModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center space-x-3 mb-4">
                <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
                  <Lightbulb className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Boîte à Idées & Recommandations</h3>
                  <p className="text-xs text-slate-400">Votre avis est transmis directement à l'équipe FacturX Guard</p>
                </div>
              </div>

              {feedbackSuccess ? (
                <div className="p-4 bg-emerald-950/60 border border-emerald-500/40 rounded-xl text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <p className="text-sm font-bold text-emerald-200">Merci pour votre recommandation !</p>
                  <p className="text-xs text-slate-400">Elle a été enregistrée avec succès dans le Cockpit.</p>
                </div>
              ) : (
                <form onSubmit={handleSendFeedback} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Catégorie
                    </label>
                    <select
                      value={feedbackCategory}
                      onChange={(e) => setFeedbackCategory(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                    >
                      <option value="FEATURE">🚀 Demande de fonctionnalité / connecteur</option>
                      <option value="IMPROVEMENT">✨ Amélioration de l'interface / vitesse</option>
                      <option value="BUG">🐛 Signalement d'anomalie</option>
                      <option value="OTHER">💬 Autre remarque</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Titre de votre idée *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Connecteur Sage 100, ou export spécifique..."
                      value={feedbackTitle}
                      onChange={(e) => setFeedbackTitle(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Détails de votre recommandation *
                    </label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Expliquez ce qui vous ferait gagner du temps dans votre gestion quotidienne..."
                      value={feedbackMessage}
                      onChange={(e) => setFeedbackMessage(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 resize-none"
                    />
                  </div>

                  <div className="flex items-center justify-end space-x-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowFeedbackModal(false)}
                      className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      disabled={feedbackSending}
                      className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition flex items-center space-x-2 disabled:opacity-50 cursor-pointer"
                    >
                      {feedbackSending ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>{feedbackSending ? 'Envoi...' : 'Envoyer ma suggestion'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
