# 📑 Guide Complet des 10 Comptes Utilisateurs & Scénarios de Test - FacturX Guard

Ce document détaille les **10 comptes entreprises réels** créés dans la base de données de **FacturX Guard**.  
Chaque compte possède un secteur d'activité distinct, un abonnement spécifique (**Compte Découverte / Pack PME Pro / Pack Cabinet Expert**), ses propres factures conformes ou à corriger dans son coffre-fort, et des scénarios de tests ciblés.

---

## 🔑 Mot de passe universel pour les 10 comptes :
```text
Facturx2026!
```
*(Vous pouvez aussi créer de nouveaux comptes libres ou vous connecter via le formulaire standard).*

---

## 📊 Tableau Récapitulatif

| N° | Entreprise | Secteur | Forfait | Email de connexion | Factures dans le coffre | Scénario de test recommandé |
|:---|:---|:---|:---|:---|:---|:---|
| **1** | **Cabinet Dupont & Associés** | Expertise Comptable | **Pack Cabinet Expert** (249€/m) | `dupont@cabinet-expertise.fr` | 2 factures (5 760 € & 15 000 €) | Audit par lot (Batch), gestion multi-dossiers |
| **2** | **BioPharm Santé France** | Laboratoire Médical | **Pack PME Pro** (99€/m) | `comptabilite@biopharm-france.com` | 1 facture (2 808,60 €) | Téléchargement XML conforme & archivage |
| **3** | **NovaTech Cloud Solutions** | SaaS / Tech Cloud | **Pack PME Pro** (99€/m) | `finance@novatech-cloud.io` | 2 factures (9 468 € & 18 240 €) | Génération de Clés API B2B & Intégration ERP |
| **4** | **Menuiserie Artisanale Dubois** | Artisanat & BTP | **Compte Découverte** (Gratuit) | `contact@menuiserie-dubois.fr` | 1 facture (3 780 €) | Test de mise à niveau Stripe vers Pack PME Pro |
| **5** | **Groupe Logistique & Fret Express** | Transport & Fret | **Pack Cabinet Expert** (249€/m) | `direction@logistique-fret-express.fr` | 2 factures (10 140 € & 4 704 €) | Suppression d'anciennes factures & réaudit |
| **6** | **BTP Construction Occitanie** | BTP & Travaux Publics | **Pack PME Pro** (99€/m) | `facturation@btp-occitanie.fr` | 1 facture (58 200 €) | Auto-réparation de calculs de TVA |
| **7** | **Restauration & Brasseries Parisiennes** | Hôtellerie / Restauration | **Compte Découverte** (Gratuit) | `gestion@brasseries-paris.fr` | 1 facture (2 184,48 €) | Test de conversion Stripe & limitation free |
| **8** | **Agence Pulse Creative Studio** | Agence Web & Design | **Compte Découverte** (Gratuit) | `hello@pulse-creative.agency` | 1 facture (7 440 €) | Téléchargement du XML et suppression définitive |
| **9** | **Société Agricole des Grands Terroirs** | Agroalimentaire & Coop | **Pack PME Pro** (99€/m) | `compta@terroirs-agri.fr` | 1 facture (11 520 €) | Dépôt d'une nouvelle facture dans le dropzone |
| **10** | **Audit & Fiscalité Méditerranée** | Cabinet Commissariat aux Comptes | **Pack Cabinet Expert** (249€/m) | `contact@audit-fiscalite-med.fr` | 2 factures (21 600 € & 9 000 €) | Connexion Stripe Connect & onboarding cabinet |

---

## 🔎 Détail Profil par Profil & Scénarios de Test

### 1. Cabinet Dupont & Associés (Grand Cabinet Comptable)
- **Email** : `dupont@cabinet-expertise.fr` | **Mot de passe** : `Facturx2026!`
- **Abonnement** : `CABINET` (Pack Cabinet Expert - 249 €/mois)
- **Documents sauvegardés** :
  - `FA-2026-DUPONT-01.xml` (Honoraire audit bilan fiscal — 5 760,00 € TTC)
  - `FA-2026-DUPONT-02.xml` (Commissariat aux comptes — 15 000,00 € TTC)
- **🎯 Test recommandé** :
  1. Rendez-vous dans l'onglet **Audit par Lot (Batch)** et testez le dépôt simultané de plusieurs factures.
  2. Ouvrez l'onglet **Mes Factures Sauvegardées** pour télécharger le XML certifié conforme.

---

### 2. BioPharm Santé France (Laboratoire Médical)
- **Email** : `comptabilite@biopharm-france.com` | **Mot de passe** : `Facturx2026!`
- **Abonnement** : `PRO` (Pack PME Pro - 99 €/mois)
- **Documents sauvegardés** :
  - `FAC-BIOPHARM-4091.xml` (Fournitures réactifs laboratoire — 2 808,60 € TTC)
- **🎯 Test recommandé** :
  1. Allez dans **Mes Factures Sauvegardées**, téléchargez le fichier XML et ouvrez-le dans un éditeur de texte pour constater la présence des balises officielles Factur-X / EN 16931.

---

### 3. NovaTech Cloud Solutions (Startup B2B SaaS)
- **Email** : `finance@novatech-cloud.io` | **Mot de passe** : `Facturx2026!`
- **Abonnement** : `PRO` (Pack PME Pro - 99 €/mois)
- **Documents sauvegardés** :
  - `INV-2026-NOVATECH-88.xml` (Licences API cloud Q4 — 9 468,00 € TTC)
  - `INV-2026-NOVATECH-89.xml` (Infrastructure Kubernetes — 18 240,00 € TTC)
- **🎯 Test recommandé** :
  1. Rendez-vous dans l'onglet **Clés API B2B & Connecteurs**.
  2. Générez une nouvelle clé API (ex: `Cle-ERP-SaaS`).
  3. Copiez la commande `cURL` affichée pour tester l'audit programmatique via terminal.

---

### 4. Menuiserie Artisanale Dubois (Artisan / TPE)
- **Email** : `contact@menuiserie-dubois.fr` | **Mot de passe** : `Facturx2026!`
- **Abonnement** : `FREE` (Compte Découverte)
- **Documents sauvegardés** :
  - `DEVIS-FA-DUBOIS-042.xml` (Rénovation fenêtres chêne — 3 780,00 € TTC — Score 90/100)
- **🎯 Test recommandé** :
  1. Rendez-vous dans l'onglet **Abonnement & Facturation**.
  2. Cliquez sur **"Passer au Pack PME Pro (99 €/mois)"** pour déclencher le portail de paiement Stripe.

---

### 5. Groupe Logistique & Fret Express (Transporteur Routier)
- **Email** : `direction@logistique-fret-express.fr` | **Mot de passe** : `Facturx2026!`
- **Abonnement** : `CABINET` (Pack Cabinet / Grand Compte)
- **Documents sauvegardés** :
  - `FRET-EXP-88901.xml` (Transport multimodal Lyon-Hambourg — 10 140,00 € TTC)
  - `FRET-EXP-88902.xml` (Entrepôt douanier — 4 704,00 € TTC)
- **🎯 Test recommandé** :
  1. Allez dans **Mes Factures Sauvegardées**.
  2. Cliquez sur le bouton rouge **🗑️ (Supprimer)** d'une des deux factures.
  3. Observez la mise à jour immédiate du compteur et de la liste.

---

### 6. BTP Construction Occitanie (Gros Œuvre)
- **Email** : `facturation@btp-occitanie.fr` | **Mot de passe** : `Facturx2026!`
- **Abonnement** : `PRO` (Pack PME Pro - 99 €/mois)
- **Documents sauvegardés** :
  - `BTP-CHANTIER-LOT3.xml` (Terrassement et fondations — 58 200,00 € TTC)
- **🎯 Test recommandé** :
  1. Dans l'onglet **Audit Unitaire**, cliquez sur **"Tester avec une facture avec erreurs"**.
  2. Observez l'analyse des anomalies (Article 242 nonies A, décalage TVA).
  3. Cliquez sur **"Auto-réparer la facture en 1 clic"** pour constater la régénération immédiate d'un document 100% conforme.

---

### 7. Restauration & Brasseries Parisiennes (Hôtellerie / Restauration)
- **Email** : `gestion@brasseries-paris.fr` | **Mot de passe** : `Facturx2026!`
- **Abonnement** : `FREE` (Compte Découverte)
- **Documents sauvegardés** :
  - `FA-BRASSERIE-NOV26.xml` (Approvisionnement Rungis — 2 184,48 € TTC)
- **🎯 Test recommandé** :
  1. Testez le bouton de passage au forfait payant.

---

### 8. Agence Pulse Creative Studio (Communication & Web)
- **Email** : `hello@pulse-creative.agency` | **Mot de passe** : `Facturx2026!`
- **Abonnement** : `FREE` (Compte Découverte)
- **Documents sauvegardés** :
  - `PULSE-2026-REFONTE.xml` (Identité visuelle & charte — 7 440,00 € TTC)
- **🎯 Test recommandé** :
  1. Sauvegardez une nouvelle facture depuis l'onglet Audit, puis supprimez-la.

---

### 9. Société Agricole des Grands Terroirs (Coopérative Agricole)
- **Email** : `compta@terroirs-agri.fr` | **Mot de passe** : `Facturx2026!`
- **Abonnement** : `PRO` (Pack PME Pro - 99 €/mois)
- **Documents sauvegardés** :
  - `AGRI-LOT-BLE-094.xml` (Céréales biologiques 20T — 11 520,00 € TTC)
- **🎯 Test recommandé** :
  1. Dépôt d'un fichier facture PDF ou XML directement par glisser-déposer.

---

### 10. Audit & Fiscalité Méditerranée (Cabinet CAC & Expertise)
- **Email** : `contact@audit-fiscalite-med.fr` | **Mot de passe** : `Facturx2026!`
- **Abonnement** : `CABINET` (Pack Cabinet Expert - 249 €/mois)
- **Documents sauvegardés** :
  - `CAC-MED-2026-AUDIT.xml` (Certification des comptes annuels — 21 600,00 € TTC)
  - `CAC-MED-2026-CONSEIL.xml` (Conseil transition DGFiP 2026 — 9 000,00 € TTC)
- **🎯 Test recommandé** :
  1. Test de l'onglet **Abonnement & Facturation** avec le bouton **"Gérer mon abonnement (Portail Stripe)"**.
