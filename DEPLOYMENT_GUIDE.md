# Guide de Déploiement en Ligne : FacturX Guard

Ce projet Next.js 15 est prêt pour un déploiement en 1 clic sur Vercel, Railway, ou n'importe quel VPS (Docker/Node.js).

## 1. Déploiement Vercel (Recommandé - Gratuit & Ultra Rapide)

1. Créez un compte sur [vercel.com](https://vercel.com).
2. Installez le CLI Vercel ou connectez votre repo Git :
   ```bash
   npm i -g vercel
   cd D:\code\saas\facturx-guard
   vercel
   ```
3. Renseignez les variables d'environnement dans le tableau de bord Vercel (copiez `.env.example`).
4. Votre SaaS est en ligne avec SSL mondial en 2 minutes.

## 2. Déploiement Docker / VPS

Un Dockerfile prêt pour la production est configuré à la racine pour être déployé sur n'importe quel serveur Linux ou conteneur cloud.

```bash
docker build -t facturx-guard .
docker run -p 3000:3000 -d facturx-guard
```

## 3. Configuration Stripe Live

Quand vous voulez activer les vrais paiements bancaires :
1. Créez vos 2 produits sur Stripe Dashboard :
   - Pack PME (99€/mois)
   - Pack Cabinet (249€/mois)
2. Collez votre clé secrète `STRIPE_SECRET_KEY=sk_live_...` et `STRIPE_WEBHOOK_SECRET=whsec_...` dans `.env`.
3. Le système bascule automatiquement du mode démonstration instantané au mode d'encaissement réel par carte bancaire.
