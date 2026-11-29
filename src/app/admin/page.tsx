'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Users,
  DollarSign,
  TrendingUp,
  Lightbulb,
  Building2,
  RefreshCw,
  LogOut,
  ArrowRight,
  CheckCircle2,
  Clock,
  MessageSquare,
  Search,
  Filter,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [searchUser, setSearchUser] = useState('');
  const [activeTab, setActiveTab] = useState<'users' | 'feedbacks'>('users');
  const [updatingUser, setUpdatingUser] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/stats');
      if (res.status === 401) {
        router.push('/auth/login?redirect=/admin');
        return;
      }
      if (res.status === 403) {
        alert('Accès refusé : Ce compte n’a pas les droits Super-Admin.');
        router.push('/dashboard');
        return;
      }
      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
        setUsers(data.users || []);
        setFeedbacks(data.feedbacks || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleUpdatePlan = async (userId: string, newPlan: 'FREE' | 'PRO' | 'CABINET') => {
    setUpdatingUser(userId);
    setActionSuccess(null);
    try {
      const res = await fetch('/api/admin/users/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, plan: newPlan }),
      });
      const data = await res.json();
      if (res.ok) {
        setActionSuccess(data.message || `Abonnement mis à jour vers ${newPlan} avec succès !`);
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, plan: newPlan } : u))
        );
        fetchAdminData();
      } else {
        alert(data.error || 'Erreur lors de la mise à jour.');
      }
    } catch (e: any) {
      alert(e.message || 'Erreur réseau');
    } finally {
      setUpdatingUser(null);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/me', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  const filteredUsers = users.filter((u) => {
    const q = searchUser.toLowerCase();
    return (
      u.companyName?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.plan?.toLowerCase().includes(q)
    );
  });

  if (loading && !stats) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center space-x-3">
        <RefreshCw className="w-6 h-6 animate-spin text-emerald-400" />
        <span className="text-sm font-medium">Chargement du Cockpit Super-Admin...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Admin Top Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link href="/admin" className="flex items-center space-x-2">
              <div className="p-2 bg-gradient-to-br from-amber-500 to-emerald-600 rounded-xl text-slate-950">
                <ShieldCheck className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold text-white">FacturX</span>
              <span className="text-lg font-light text-emerald-400">Admin</span>
            </Link>
            <span className="text-slate-600">|</span>
            <span className="text-xs text-amber-400 font-semibold px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30">
              Cockpit Super-Admin
            </span>
          </div>

          <div className="flex items-center space-x-4">
            <Link
              href="/dashboard"
              className="text-xs text-slate-400 hover:text-white px-3 py-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 transition flex items-center space-x-1"
            >
              <span>Vue Client</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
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

      {/* Main Admin Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {actionSuccess && (
          <div className="p-4 bg-emerald-950/60 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {/* 4 Financial & User KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* MRR Card */}
          <div className="p-5 bg-gradient-to-br from-slate-900 to-slate-950 border border-emerald-500/40 rounded-2xl shadow-xl space-y-2 relative overflow-hidden">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
              <span>Chiffre d’Affaires Mensuel</span>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-3xl font-black text-white">
              {(stats?.mrr || 0).toLocaleString('fr-FR')} € <span className="text-xs font-normal text-slate-400">/ mois</span>
            </div>
            <div className="text-[11px] text-emerald-400 font-semibold flex items-center space-x-1">
              <TrendingUp className="w-3 h-3" />
              <span>ARR annuel : {(stats?.arr || 0).toLocaleString('fr-FR')} €</span>
            </div>
          </div>

          {/* Total Users */}
          <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-2">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
              <span>Utilisateurs Inscrits</span>
              <Users className="w-4 h-4 text-sky-400" />
            </div>
            <div className="text-3xl font-black text-white">{stats?.totalUsers || 0}</div>
            <p className="text-[11px] text-slate-400">Entreprises & Cabinets répertoriés</p>
          </div>

          {/* Subscriptions Breakdown */}
          <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-2">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
              <span>Abonnements Payants</span>
              <Building2 className="w-4 h-4 text-teal-400" />
            </div>
            <div className="text-3xl font-black text-teal-400">
              {(stats?.planCounts?.PRO || 0) + (stats?.planCounts?.CABINET || 0)}
            </div>
            <p className="text-[11px] text-slate-400">
              {stats?.planCounts?.CABINET || 0} Cabinet (249€) • {stats?.planCounts?.PRO || 0} Pro (99€)
            </p>
          </div>

          {/* Feedback & Recommendations */}
          <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-2">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
              <span>Boîte à Idées</span>
              <Lightbulb className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-3xl font-black text-amber-400">{feedbacks.length}</div>
            <p className="text-[11px] text-slate-400">Suggestions reçues des clients</p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-800 space-x-4">
          <button
            onClick={() => setActiveTab('users')}
            className={`pb-3 text-sm font-bold transition flex items-center space-x-2 border-b-2 cursor-pointer ${
              activeTab === 'users'
                ? 'border-emerald-400 text-white'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Gestion des Utilisateurs ({users.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('feedbacks')}
            className={`pb-3 text-sm font-bold transition flex items-center space-x-2 border-b-2 cursor-pointer ${
              activeTab === 'feedbacks'
                ? 'border-amber-400 text-white'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Lightbulb className="w-4 h-4" />
            <span>Recommandations & Boîte à Idées ({feedbacks.length})</span>
          </button>
        </div>

        {/* TAB 1: USER MANAGEMENT */}
        {activeTab === 'users' && (
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Rechercher une entreprise, un email ou un forfait..."
                  value={searchUser}
                  onChange={(e) => setSearchUser(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                onClick={fetchAdminData}
                className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition cursor-pointer self-end sm:self-auto"
                title="Actualiser la liste"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/70 text-slate-400">
                    <th className="py-3 px-4 font-semibold">Entreprise</th>
                    <th className="py-3 px-4 font-semibold">Email</th>
                    <th className="py-3 px-3 font-semibold text-center">Forfait Actuel</th>
                    <th className="py-3 px-3 font-semibold text-center">Audits</th>
                    <th className="py-3 px-4 font-semibold text-right">Modifier le forfait</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-850/40 transition">
                      <td className="py-3 px-4 font-semibold text-white">
                        <div className="flex items-center space-x-2">
                          <span>{u.companyName}</span>
                          {u.role === 'ADMIN' && (
                            <span className="text-[10px] px-1.5 py-0.2 bg-amber-500/20 text-amber-300 rounded border border-amber-500/30">
                              Admin
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-400">{u.email}</td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            u.plan === 'CABINET'
                              ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                              : u.plan === 'PRO'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}
                        >
                          {u.plan}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center text-slate-400">{u.auditsCount || 0}</td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center space-x-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                          <button
                            type="button"
                            disabled={updatingUser === u.id || u.plan === 'FREE'}
                            onClick={() => handleUpdatePlan(u.id, 'FREE')}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer disabled:opacity-50 ${
                              u.plan === 'FREE'
                                ? 'bg-slate-800 text-white'
                                : 'text-slate-400 hover:text-white hover:bg-slate-900'
                            }`}
                            title="Passer en formule Gratuite"
                          >
                            Gratuit
                          </button>
                          <button
                            type="button"
                            disabled={updatingUser === u.id || u.plan === 'PRO'}
                            onClick={() => handleUpdatePlan(u.id, 'PRO')}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer disabled:opacity-50 ${
                              u.plan === 'PRO'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                                : 'text-slate-400 hover:text-emerald-400 hover:bg-slate-900'
                            }`}
                            title="Passer en formule PME Pro (99 €/m)"
                          >
                            Pro 99€
                          </button>
                          <button
                            type="button"
                            disabled={updatingUser === u.id || u.plan === 'CABINET'}
                            onClick={() => handleUpdatePlan(u.id, 'CABINET')}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer disabled:opacity-50 ${
                              u.plan === 'CABINET'
                                ? 'bg-teal-500/20 text-teal-400 border border-teal-500/40'
                                : 'text-slate-400 hover:text-teal-400 hover:bg-slate-900'
                            }`}
                            title="Passer en formule Cabinet Expert (249 €/m)"
                          >
                            Cabinet 249€
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: USER RECOMMENDATIONS / FEEDBACK BOX */}
        {activeTab === 'feedbacks' && (
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-white">Suggestions & Recommandations des Clients</h3>
              <p className="text-xs text-slate-400">
                Consultez en direct ce que les entreprises et cabinets comptables demandent pour faire évoluer le produit.
              </p>
            </div>

            <div className="space-y-3">
              {feedbacks.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">Aucune suggestion reçue pour le moment.</div>
              ) : (
                feedbacks.map((fb) => (
                  <div
                    key={fb.id}
                    className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2 hover:border-slate-700 transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-white text-sm">{fb.title}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            fb.category === 'FEATURE'
                              ? 'bg-sky-500/20 text-sky-300'
                              : fb.category === 'AMELIORATION'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {fb.category}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded self-start sm:self-auto ${
                          fb.status === 'VALIDE'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : fb.status === 'EN_COURS'
                            ? 'bg-teal-500/20 text-teal-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {fb.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{fb.message}</p>

                    <div className="flex items-center space-x-3 text-[11px] text-slate-500 pt-1 border-t border-slate-900">
                      <span>Proposé par : <strong>{fb.companyName}</strong> ({fb.userEmail})</span>
                      <span>• Le : {new Date(fb.createdAt).toLocaleDateString('fr-FR')}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
