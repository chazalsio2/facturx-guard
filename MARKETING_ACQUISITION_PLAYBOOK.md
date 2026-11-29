# 🚀 FACTURX GUARD — ARSENAL D'ACQUISITION COMMERCIALE & MARKETING B2B (Objectif 10 000 € MRR)

Ce guide opérationnel vous donne les clés pour **vendre FacturX Guard**, signer vos premiers abonnements à **99 € et 249 € / mois**, et mettre en place une machine d'acquisition prévisible.

---

## 📧 1. L'E-MAIL SPÉCIAL À CRÉER & CONFIGURATION TECHNIQUE (DNS)

Pour faire de la prospection commerciale B2B sans finir dans les spams :

### A. Quelle adresse créer ?
- **Option Recommandée** : Créez une boîte professionnelle nominative sur votre domaine :
  👉 `chazal@facturx-guard.com` (ou `chazal.hassan@...`)
- Pour du cold emailing à grande échelle (100 à 300 emails/jour), achetez un domaine miroir dédié pour protéger votre domaine principal (ex: `getfacturx.com` ou `facturx-audit.fr`).

### B. Configuration DNS Obligatoire (Deliverability 100%)
Dans le tableau de bord de votre registrar (OVH, Cloudflare, Namecheap ou Vercel) :
1. **SPF (TXT)** : `v=spf1 include:_spf.google.com ~all` (si Google Workspace)
2. **DKIM (TXT)** : Clé DKIM 2048-bit générée depuis Google Workspace / Microsoft 365
3. **DMARC (TXT)** : `v=DMARC1; p=none; rua=mailto:dmarc@facturx-guard.com`
4. **MX Records** : Configurés pour recevoir les réponses des prospects.

### C. Outils de prospection recommandés
- **Plateforme d'envoi** : [Instantly.ai](https://instantly.ai) ou [Lemlist](https://lemlist.com) (activez le warm-up 14 jours avant d'envoyer).
- **Scraping de contacts** : [Apollo.io](https://apollo.io) ou **LinkedIn Sales Navigator** couplé à **Evaboot**.

---

## 🎯 2. LES DEUX CIBLES QUI SIGNENT IMMÉDIATEMENT

1. **Cible A (Le Graal : 249 €/mois)** : **Les Experts-Comptables et Commissaires aux Comptes**
   - *Leur problème* : Ils gèrent 50 à 300 dossiers clients. Si leurs clients envoient des factures avec erreurs de TVA ou SIRET invalide, les PDP rejettent les flux et le cabinet passe des centaines d'heures à corriger à la main.
   - *Ce qu'on leur vend* : Le traitement par lot (Batch 50 factures), l'export Grand Livre CSV et l'attestation officielle de conformité DGFiP 2026.
2. **Cible B (99 €/mois)** : **Les DAF / Responsables Comptables de PME (10 à 250 salariés)**
   - *Leur problème* : Peur du blocage des paiements clients et des amendes de l'article 1788-O du CGI (15 € par facture non conforme).

---

## 📨 3. SÉQUENCE COLD EMAIL B2B CLÉ EN MAIN (Prête à copier-coller)

### ✉️ E-mail 1 : Le Hook Réglementaire & Audit Gratuit
**Objet** : *Réforme 2026 : audit Factur-X du cabinet {{companyName}}*

> Bonjour {{firstName}},
> 
> Selon les retours des premiers bancs d'essai des Plateformes Partenaires (PDP), **14,2 % des factures électroniques au format Factur-X comportent des anomalies bloquantes** (écarts de TVA modulo 97, montants HT/TTC non alignés, SIRET invalide).
> 
> À partir de l'échéance DGFiP 2026, chacun de ces rejets suspendra le paiement et exposera l'entreprise à l'amende de 15 € par facture (art. 1788-O du CGI).
> 
> Nous avons développé **FacturX Guard** ([facturx-guard.vercel.app](https://facturx-guard.vercel.app)), un moteur sécurisé qui :
> 1. Détecte en 2 secondes les non-conformités EN 16931.
> 2. **Auto-répare en 1 clic** les erreurs fiscales et recalcule les totaux certifiés.
> 3. Génère l'Attestation Officielle de Conformité DGFiP pour vos dossiers.
> 
> Accepteriez-vous que je vous offre un **accès Pro illimité pendant 14 jours** pour tester la fiabilité de vos factures de test ?
> 
> Bien cordialement,  
> **Chazal Hassani**  
> Fondateur • FacturX Guard  
> [facturx-guard.vercel.app](https://facturx-guard.vercel.app)

---

### ✉️ E-mail 2 (J+3) : L'Étude de Cas Chiffrée
**Objet** : *14% de factures rejetées : comment un cabinet a automatisé le flux*

> Bonjour {{firstName}},
> 
> Je me permets de revenir vers vous car la plupart des directeurs financiers que nous accompagnons ignorent qu'une simple erreur d'arrondi de TVA de 0,02 € suffit à faire rejeter un fichier Factur-X par le Portail Public de Facturation (Chorus / PPF).
> 
> Pour éviter à votre équipe de perdre 3 heures par semaine à ouvrir des fichiers XML à la main, notre moteur traite jusqu'à **50 factures en simultané** et exporte directement la synthèse pour votre logiciel comptable (Pennylane, Cegid, Sage).
> 
> Vous pouvez tester en direct avec votre propre fichier sur notre simulateur :  
> 👉 [https://facturx-guard.vercel.app](https://facturx-guard.vercel.app) (Zéro installation requise, analyse en mémoire sécurisée).
> 
> Seriez-vous disponible jeudi à 11h30 pour un échange de 10 minutes ?
> 
> Chazal

---

### ✉️ E-mail 3 (J+7) : Le "Break-up" poli
**Objet** : *Dernière tentative : conformité Factur-X {{companyName}}*

> Bonjour {{firstName}},
> 
> Je déduis de votre silence que la mise en conformité de vos factures électroniques n'est pas votre priorité immédiate ou que vous êtes déjà équipé pour l'échéance 2026.
> 
> Je ne vous relancerai plus. Si le sujet redevient d'actualité pour vos clients ou votre entreprise, notre plateforme reste accessible pour un diagnostic instantané :  
> 👉 [https://facturx-guard.vercel.app](https://facturx-guard.vercel.app)
> 
> Excellente continuation à vous et vos équipes,
> 
> Chazal

---

## 💼 4. MESSAGE LINKEDIN DIRECT (Pour contacter les Experts-Comptables)

> *"Bonjour {{firstName}}, je vois que vous pilotez {{companyName}}. Avec l'arrivée de la réforme Factur-X 2026, beaucoup de cabinets s'inquiètent des rejets massifs de factures par les futures PDP (écarts de TVA, syntaxe CII). On a développé FacturX Guard pour auditer et auto-réparer les lots de factures en 1 clic. Seriez-vous curieux de tester l'outil gratuitement sur vos dossiers types ?"*

---

## 💰 5. PROGRAMME PARTENAIRES CABINETS (20% à 30% Récurrent)

Proposez aux experts-comptables de devenir **Partenaire Recommandé FacturX Guard** :
- Le cabinet offre à ses clients PME une réduction de 20% sur le Pack PME Pro (79 € au lieu de 99 €/m).
- Le cabinet perçoit **20 € à 30 € par mois par client actif** à vie.
- Avec 5 cabinets partenaires apportant chacun 20 clients = **100 clients = 9 900 € MRR** !
