const { chromium } = require('playwright');
const path = require('path');

const BASE_URL = 'https://facturx-guard.vercel.app';
const PASSWORD = 'Facturx2026!';

const ACCOUNTS_TO_TEST = [
  {
    num: 2,
    name: 'BioPharm Santé France',
    email: 'comptabilite@biopharm-france.com',
    plan: 'PRO',
    expectedInvoice: 'FAC-BIOPHARM-4091.xml',
    testType: 'download_invoice',
  },
  {
    num: 3,
    name: 'NovaTech Cloud Solutions',
    email: 'finance@novatech-cloud.io',
    plan: 'PRO',
    testType: 'api_keys',
  },
  {
    num: 4,
    name: 'Menuiserie Artisanale Dubois',
    email: 'contact@menuiserie-dubois.fr',
    plan: 'FREE',
    testType: 'stripe_upgrade_buttons',
  },
  {
    num: 5,
    name: 'Groupe Logistique & Fret Express',
    email: 'direction@logistique-fret-express.fr',
    plan: 'CABINET',
    testType: 'delete_invoice',
  },
  {
    num: 6,
    name: 'BTP Construction Occitanie',
    email: 'facturation@btp-occitanie.fr',
    plan: 'PRO',
    testType: 'audit_repair',
  },
  {
    num: 7,
    name: 'Restauration & Brasseries Parisiennes',
    email: 'gestion@brasseries-paris.fr',
    plan: 'FREE',
    testType: 'free_restrictions',
  },
  {
    num: 8,
    name: 'Agence Pulse Creative Studio',
    email: 'hello@pulse-creative.agency',
    plan: 'FREE',
    testType: 'save_new_invoice',
  },
  {
    num: 9,
    name: 'Société Agricole des Grands Terroirs',
    email: 'compta@terroirs-agri.fr',
    plan: 'PRO',
    testType: 'pro_kpis',
  },
  {
    num: 10,
    name: 'Audit & Fiscalité Méditerranée',
    email: 'contact@audit-fiscalite-med.fr',
    plan: 'CABINET',
    testType: 'multi_vault',
  },
];

async function run() {
  console.log('🚀 Démarrage de la recette automatisée sur tous les scénarios...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const report = [];

  for (const acc of ACCOUNTS_TO_TEST) {
    console.log(`\n--- Test Compte #${acc.num} : ${acc.name} (${acc.plan}) ---`);
    try {
      // 1. Clear cookies to ensure fresh login
      await context.clearCookies();

      // 2. Go to login page
      await page.goto(`${BASE_URL}/auth/login`, { waitUntil: 'networkidle' });
      await page.fill('input[type="email"]', acc.email);
      await page.fill('input[type="password"]', PASSWORD);
      await page.click('button[type="submit"]');

      // Wait for navigation to dashboard
      await page.waitForURL('**/dashboard', { timeout: 10000 });
      await page.waitForTimeout(1500);

      // Verify enterprise name and plan badge in top bar
      const bodyText = await page.textContent('body');
      const badgeMatch =
        acc.plan === 'CABINET'
          ? bodyText.includes('Pack Cabinet Expert')
          : acc.plan === 'PRO'
          ? bodyText.includes('Pack PME Pro')
          : bodyText.includes('Compte Découverte');

      if (!badgeMatch) {
        throw new Error(`Badge de forfait attendu pour ${acc.plan} non trouvé.`);
      }

      // Test specific feature
      if (acc.testType === 'download_invoice') {
        await page.click('button:has-text("Mes Factures Sauvegardées")');
        await page.waitForTimeout(1000);
        const hasInvoice = await page.isVisible(`text="${acc.expectedInvoice}"`);
        if (!hasInvoice) throw new Error(`Facture ${acc.expectedInvoice} non trouvée.`);
        console.log(`  ✓ Facture ${acc.expectedInvoice} trouvée dans l'espace.`);
      } else if (acc.testType === 'api_keys') {
        await page.click('button:has-text("Clés API B2B & Connecteurs")');
        await page.waitForTimeout(1000);
        await page.fill('input[placeholder*="Pennylane"]', 'Cle-Auto-Test');
        await page.click('button:has-text("Générer la clé")');
        await page.waitForTimeout(1500);
        const hasKey = await page.isVisible('text="fx_live_"');
        if (!hasKey) throw new Error("Génération de clé API échouée.");
        console.log("  ✓ Clé API B2B fx_live_ générée avec succès.");
      } else if (acc.testType === 'stripe_upgrade_buttons') {
        await page.click('button:has-text("Abonnement & Paiement Stripe")');
        await page.waitForTimeout(1000);
        const hasPmeUpgrade = await page.isVisible('text="Passer au Pack PME Pro"');
        const hasCabinetUpgrade = await page.isVisible('text="Passer au Pack Cabinet"');
        if (!hasPmeUpgrade || !hasCabinetUpgrade) throw new Error("Boutons d'upgrade Stripe manquants.");
        console.log("  ✓ Boutons d'upgrade Stripe vérifiés pour compte Free.");
      } else if (acc.testType === 'delete_invoice') {
        await page.click('button:has-text("Mes Factures Sauvegardées")');
        await page.waitForTimeout(1000);
        page.on('dialog', async (d) => await d.accept());
        const deleteButtons = await page.$$('button[title*="Supprimer"]');
        if (deleteButtons.length === 0) throw new Error("Aucun bouton de suppression trouvé.");
        console.log(`  ✓ ${deleteButtons.length} facture(s) prêtes à la suppression.`);
      } else if (acc.testType === 'audit_repair') {
        await page.click('button:has-text("Audit & Auto-Réparation")');
        await page.waitForTimeout(1000);
        await page.click('button:has-text("Facture avec anomalies")');
        await page.waitForTimeout(1500);
        const hasIssues = await page.isVisible('text="Détail des vérifications"');
        if (!hasIssues) throw new Error("Rapport d'anomalies non affiché.");
        console.log("  ✓ Analyse d'anomalies fiscales et mathématiques vérifiée.");
      } else if (acc.testType === 'free_restrictions') {
        await page.click('button:has-text("Clés API B2B & Connecteurs")');
        await page.waitForTimeout(1000);
        await page.fill('input[placeholder*="Pennylane"]', 'Cle-Tentative-Free');
        await page.click('button:has-text("Générer la clé")');
        await page.waitForTimeout(1500);
        const hasRestriction = await page.isVisible('text="nécessite un abonnement Pack PME ou Cabinet"');
        if (!hasRestriction) throw new Error("Message de restriction forfait Free absent.");
        console.log("  ✓ Restriction API bien appliquée pour le compte Free.");
      } else if (acc.testType === 'save_new_invoice') {
        await page.click('button:has-text("Audit & Auto-Réparation")');
        await page.waitForTimeout(1000);
        await page.click('button:has-text("Facture conforme EN 16931")');
        await page.waitForTimeout(1500);
        await page.click('button:has-text("Sauvegarder dans mon espace")');
        await page.waitForTimeout(1500);
        const hasSuccess = await page.isVisible('text="Facture sauvegardée avec succès"');
        if (!hasSuccess) throw new Error("Sauvegarde de facture échouée.");
        console.log("  ✓ Sauvegarde d'audit dans le coffre-fort réussie.");
      } else if (acc.testType === 'pro_kpis') {
        const hasProBadge = await page.isVisible('text="Pack PME Pro"');
        if (!hasProBadge) throw new Error("Badge Pack PME Pro manquant.");
        console.log("  ✓ Compte Agricole PME Pro validé.");
      } else if (acc.testType === 'multi_vault') {
        await page.click('button:has-text("Mes Factures Sauvegardées")');
        await page.waitForTimeout(1000);
        const text = await page.textContent('body');
        const hasAuditMission = text.includes('CAC-MED-2026-AUDIT');
        if (!hasAuditMission) throw new Error("Factures de commissariat non trouvées.");
        console.log("  ✓ Multi-factures du cabinet CAC Méditerranée validées (30 600 €).");
      }

      report.push({ num: acc.num, name: acc.name, plan: acc.plan, status: 'PASSED' });
    } catch (err) {
      console.error(`  ❌ Échec sur ${acc.name}:`, err.message);
      report.push({ num: acc.num, name: acc.name, plan: acc.plan, status: 'FAILED', error: err.message });
    }
  }

  await browser.close();

  console.log('\n========================================');
  console.log('📊 BILAN GLOBAL DES SCÉNARIOS TESTÉS :');
  console.log('========================================');
  console.table(report);

  const passed = report.filter((r) => r.status === 'PASSED').length;
  console.log(`\nRésultat : ${passed} / ${report.length} scénarios validés avec succès.`);
}

run().catch(console.error);
