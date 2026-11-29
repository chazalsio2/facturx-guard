import { InvoiceData, ValidationIssue, ValidationReport } from './types';
import { validateFrenchVat, validateSiren, validateSiret } from './validators/luhn';
import { validateChorusProRequirements } from './validators/connectors';

export function validateInvoice(
  invoice: InvoiceData,
  fileName: string,
  fileType: 'PDF_A3' | 'XML'
): ValidationReport {
  const issues: ValidationIssue[] = [];

  // 1. Mandatory Header Mentions
  if (!invoice.invoiceNumber || invoice.invoiceNumber.trim() === '') {
    issues.push({
      id: 'MISSING_INVOICE_NUMBER',
      category: 'MANDATORY_MENTION',
      severity: 'ERROR',
      ruleCode: 'BR-02',
      message: 'Numéro de facture manquant ou vide. Obligatoire selon l’article 242 nonies A du CGI.',
      autoFixable: false,
    });
  }

  if (!invoice.issueDate || !/^\d{4}-\d{2}-\d{2}$/.test(invoice.issueDate)) {
    issues.push({
      id: 'INVALID_ISSUE_DATE',
      category: 'MANDATORY_MENTION',
      severity: 'ERROR',
      ruleCode: 'BR-03',
      message: 'Date d’émission manquante ou au format invalide (attendu: AAAA-MM-JJ).',
      autoFixable: false,
    });
  }

  // 2. Seller Legal Identifiers
  if (!invoice.seller.name || invoice.seller.name.trim() === '') {
    issues.push({
      id: 'MISSING_SELLER_NAME',
      category: 'MANDATORY_MENTION',
      severity: 'ERROR',
      ruleCode: 'BR-CO-26',
      message: 'Dénomination ou raison sociale du vendeur manquante.',
      autoFixable: false,
    });
  }

  if (invoice.seller.country === 'FR') {
    if (!invoice.seller.siret && !invoice.seller.siren) {
      issues.push({
        id: 'MISSING_SELLER_SIRET',
        category: 'LEGAL_ID',
        severity: 'ERROR',
        ruleCode: 'FR-R-01',
        message: 'Identifiant légal SIRET ou SIREN du vendeur français manquant.',
        autoFixable: false,
      });
    } else {
      if (invoice.seller.siren) {
        const sirenRes = validateSiren(invoice.seller.siren);
        if (!sirenRes.valid) {
          issues.push({
            id: 'INVALID_SELLER_SIREN',
            category: 'LEGAL_ID',
            severity: 'ERROR',
            ruleCode: 'FR-R-02',
            message: `SIREN vendeur invalide : ${sirenRes.reason}`,
            autoFixable: false,
          });
        }
      }
      if (invoice.seller.siret) {
        const siretRes = validateSiret(invoice.seller.siret);
        if (!siretRes.valid) {
          issues.push({
            id: 'INVALID_SELLER_SIRET',
            category: 'LEGAL_ID',
            severity: 'WARNING',
            ruleCode: 'FR-R-03',
            message: `SIRET vendeur invalide : ${siretRes.reason}`,
            autoFixable: false,
          });
        }
      }
    }

    // French VAT check
    if (!invoice.seller.vatNumber) {
      issues.push({
        id: 'MISSING_SELLER_VAT',
        category: 'MANDATORY_MENTION',
        severity: 'WARNING',
        ruleCode: 'BR-CO-09',
        message: 'Numéro de TVA intracommunautaire du vendeur non spécifié.',
        autoFixable: invoice.seller.siren ? validateSiren(invoice.seller.siren).valid : false,
        fixSuggestion: invoice.seller.siren ? 'Générer automatiquement le numéro de TVA français à partir du SIREN valide.' : undefined,
      });
    } else {
      const vatRes = validateFrenchVat(invoice.seller.vatNumber);
      if (!vatRes.valid) {
        issues.push({
          id: 'INVALID_SELLER_VAT',
          category: 'LEGAL_ID',
          severity: 'ERROR',
          ruleCode: 'BR-CO-09-KEY',
          message: `Numéro de TVA vendeur incorrect : ${vatRes.reason}`,
          autoFixable: invoice.seller.siren ? validateSiren(invoice.seller.siren).valid : false,
          fixSuggestion: 'Recalculer la clé de TVA FR modulo 97 conforme.',
        });
      }
    }
  }

  // Seller Address
  if (!invoice.seller.city || !invoice.seller.postalCode) {
    issues.push({
      id: 'INCOMPLETE_SELLER_ADDRESS',
      category: 'MANDATORY_MENTION',
      severity: 'WARNING',
      ruleCode: 'BR-08',
      message: 'Adresse du vendeur incomplète (Code postal ou Ville manquant).',
      autoFixable: false,
    });
  }

  // 3. Buyer Legal Identifiers
  if (!invoice.buyer.name || invoice.buyer.name.trim() === '') {
    issues.push({
      id: 'MISSING_BUYER_NAME',
      category: 'MANDATORY_MENTION',
      severity: 'ERROR',
      ruleCode: 'BR-07',
      message: 'Dénomination ou raison sociale de l’acheteur manquante.',
      autoFixable: false,
    });
  }

  if (invoice.buyer.country === 'FR' && invoice.buyer.siren) {
    const sirenRes = validateSiren(invoice.buyer.siren);
    if (!sirenRes.valid) {
      issues.push({
        id: 'INVALID_BUYER_SIREN',
        category: 'LEGAL_ID',
        severity: 'WARNING',
        ruleCode: 'FR-R-04',
        message: `SIREN acheteur invalide : ${sirenRes.reason}`,
        autoFixable: false,
      });
    }
  }

  // 4. Arithmetic & Tax Consistency
  const lines = invoice.lines;
  let calculatedLineTotalNet = 0;
  let calculatedTaxTotal = 0;

  for (const line of lines) {
    const expectedLineNet = +(line.quantity * line.unitPrice).toFixed(2);
    if (Math.abs(expectedLineNet - line.lineTotalNet) > 0.05) {
      issues.push({
        id: `ARITHMETIC_LINE_${line.id}`,
        category: 'ARITHMETIC',
        severity: 'WARNING',
        ruleCode: 'BR-22',
        message: `Ligne "${line.description}" : total net (${line.lineTotalNet} €) différent du produit quantité x prix (${expectedLineNet} €).`,
        autoFixable: true,
        fixSuggestion: `Ajuster le total de ligne à ${expectedLineNet.toFixed(2)} €.`,
      });
    }
    calculatedLineTotalNet += line.lineTotalNet;
    calculatedTaxTotal += +(line.lineTotalNet * (line.vatRate / 100)).toFixed(2);
  }

  calculatedLineTotalNet = +calculatedLineTotalNet.toFixed(2);
  calculatedTaxTotal = +calculatedTaxTotal.toFixed(2);
  const calculatedGrandTotal = +(calculatedLineTotalNet + calculatedTaxTotal).toFixed(2);

  // Check sum of lines vs declared LineTotalNet (if lines exist)
  if (lines.length > 0) {
    if (Math.abs(calculatedLineTotalNet - invoice.totals.lineTotalNet) > 0.05) {
      issues.push({
        id: 'ARITHMETIC_LINES_SUM_MISMATCH',
        category: 'ARITHMETIC',
        severity: 'ERROR',
        ruleCode: 'BR-CO-10',
        message: `Total net des lignes (${invoice.totals.lineTotalNet} €) ne correspond pas à la somme effective des lignes (${calculatedLineTotalNet} €).`,
        autoFixable: true,
        fixSuggestion: `Réaligner le total net de la facture à ${calculatedLineTotalNet.toFixed(2)} €.`,
      });
    }
  }

  // Check Tax Total
  if (lines.length > 0 && Math.abs(calculatedTaxTotal - invoice.totals.taxTotal) > 0.05) {
    issues.push({
      id: 'ARITHMETIC_TAX_SUM_MISMATCH',
      category: 'ARITHMETIC',
      severity: 'ERROR',
      ruleCode: 'BR-CO-12',
      message: `Total TVA déclaré (${invoice.totals.taxTotal} €) en écart avec la TVA calculée (${calculatedTaxTotal} €).`,
      autoFixable: true,
      fixSuggestion: `Corriger le montant total de la taxe à ${calculatedTaxTotal.toFixed(2)} €.`,
    });
  }

  // Check Grand Total (TTC) = LineTotalNet + TaxTotal
  const expectedTTC = +(invoice.totals.lineTotalNet + invoice.totals.taxTotal).toFixed(2);
  if (Math.abs(expectedTTC - invoice.totals.grandTotal) > 0.05) {
    issues.push({
      id: 'ARITHMETIC_GRAND_TOTAL_MISMATCH',
      category: 'ARITHMETIC',
      severity: 'ERROR',
      ruleCode: 'BR-CO-15',
      message: `Total TTC (${invoice.totals.grandTotal} €) n'est pas égal au Total HT (${invoice.totals.lineTotalNet} €) + Total TVA (${invoice.totals.taxTotal} €) = ${expectedTTC} €.`,
      autoFixable: true,
      fixSuggestion: `Recalculer le Total TTC à ${expectedTTC.toFixed(2)} €.`,
    });
  }

  // 5. Profile Compliance
  if (invoice.profile === 'BASIC_WL' && lines.length > 0) {
    issues.push({
      id: 'PROFILE_RESTRICTION_BASIC_WL',
      category: 'PROFILE_COMPLIANCE',
      severity: 'WARNING',
      ruleCode: 'BR-FX-01',
      message: 'Le profil BASIC_WL (Without Lines) ne doit théoriquement pas comporter de détails de lignes.',
      autoFixable: false,
    });
  }

  // 6. Chorus Pro (B2G) advisory checks if public buyer is suspected
  const buyerNameLower = (invoice.buyer.name || '').toLowerCase();
  const isLikelyPublicBuyer =
    buyerNameLower.includes('mairie') ||
    buyerNameLower.includes('commune') ||
    buyerNameLower.includes('ministere') ||
    buyerNameLower.includes('hopital') ||
    buyerNameLower.includes('universite') ||
    buyerNameLower.includes('prefecture') ||
    buyerNameLower.includes('departement') ||
    buyerNameLower.includes('region') ||
    buyerNameLower.includes('chru') ||
    buyerNameLower.includes('cpam');

  if (isLikelyPublicBuyer) {
    const chorusIssues = validateChorusProRequirements(invoice);
    issues.push(...chorusIssues);
  }

  // Statistics & Score calculation
  const errorsCount = issues.filter((i) => i.severity === 'ERROR').length;
  const warningsCount = issues.filter((i) => i.severity === 'WARNING').length;
  const infoCount = issues.filter((i) => i.severity === 'INFO').length;
  const autoFixableCount = issues.filter((i) => i.autoFixable).length;

  let score = 100 - errorsCount * 25 - warningsCount * 8;
  if (score < 0) score = 0;

  let complianceLevel: ValidationReport['complianceLevel'] = 'TOTALEMENT_CONFORME';
  if (errorsCount > 0) {
    complianceLevel = 'REJET_DGFiP';
  } else if (warningsCount > 0) {
    complianceLevel = 'CONFORME_AVEC_RESERVES';
  }

  return {
    isValid: errorsCount === 0,
    score,
    complianceLevel,
    fileName,
    fileType,
    profileDetected: invoice.profile,
    invoiceData: invoice,
    issues,
    stats: {
      errorsCount,
      warningsCount,
      infoCount,
      autoFixableCount,
    },
    validatedAt: new Date().toISOString(),
  };
}
