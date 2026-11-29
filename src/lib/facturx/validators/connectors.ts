import { validateSiren, validateSiret } from './luhn';
import { InvoiceData, ValidationIssue } from '../types';

export interface PeppolParticipantResult {
  valid: boolean;
  scheme: '0009' | '0002' | '9957' | 'OTHER';
  value: string;
  peppolId: string;
  directoryUrl: string;
  error?: string;
}

/**
 * Validates and formats a Peppol Participant ID for French PDP routing
 * Standard Peppol scheme for French SIREN: 0009:123456789
 * Standard Peppol scheme for French SIRET: 0002:12345678900012
 */
export function validatePeppolParticipant(rawParticipant: string): PeppolParticipantResult {
  if (!rawParticipant) {
    return {
      valid: false,
      scheme: 'OTHER',
      value: '',
      peppolId: '',
      directoryUrl: '',
      error: 'Identifiant Peppol manquant.',
    };
  }

  // Strip prefix like iso6523-actorid-upis::
  const cleaned = rawParticipant.replace(/^iso6523-actorid-upis::/i, '').trim();
  const parts = cleaned.split(':');

  const part0 = parts[0] ?? '';
  const part1 = parts[1] ?? '';

  if (parts.length === 1) {
    // Attempt auto-detection if only digits provided
    const val = part0.replace(/\s+/g, '');
    if (val.length === 9) {
      const luhn = validateSiren(val);
      return {
        valid: luhn.valid,
        scheme: '0009',
        value: val,
        peppolId: `iso6523-actorid-upis::0009:${val}`,
        directoryUrl: `https://directory.peppol.eu/participant/iso6523-actorid-upis%3A%3A0009%3A${val}`,
        error: luhn.valid ? undefined : 'SIREN invalide selon algorithme de Luhn.',
      };
    }
    if (val.length === 14) {
      const luhn = validateSiret(val);
      return {
        valid: luhn.valid,
        scheme: '0002',
        value: val,
        peppolId: `iso6523-actorid-upis::0002:${val}`,
        directoryUrl: `https://directory.peppol.eu/participant/iso6523-actorid-upis%3A%3A0002%3A${val}`,
        error: luhn.valid ? undefined : 'SIRET invalide selon algorithme de Luhn.',
      };
    }
    return {
      valid: false,
      scheme: 'OTHER',
      value: val,
      peppolId: cleaned,
      directoryUrl: '',
      error: 'Format Peppol non reconnu (attendu scheme:identifiant, ex: 0009:123456789).',
    };
  }

  const scheme = part0;
  const value = part1.replace(/\s+/g, '');

  if (scheme === '0009') {
    const luhn = validateSiren(value);
    return {
      valid: luhn.valid,
      scheme: '0009',
      value,
      peppolId: `iso6523-actorid-upis::0009:${value}`,
      directoryUrl: `https://directory.peppol.eu/participant/iso6523-actorid-upis%3A%3A0009%3A${value}`,
      error: luhn.valid ? undefined : 'SIREN Peppol non conforme modulo 10 (Luhn).',
    };
  }

  if (scheme === '0002') {
    const luhn = validateSiret(value);
    return {
      valid: luhn.valid,
      scheme: '0002',
      value,
      peppolId: `iso6523-actorid-upis::0002:${value}`,
      directoryUrl: `https://directory.peppol.eu/participant/iso6523-actorid-upis%3A%3A0002%3A${value}`,
      error: luhn.valid ? undefined : 'SIRET Peppol non conforme modulo 10 (Luhn).',
    };
  }

  return {
    valid: true,
    scheme: 'OTHER',
    value,
    peppolId: `iso6523-actorid-upis::${scheme}:${value}`,
    directoryUrl: `https://directory.peppol.eu/participant/iso6523-actorid-upis%3A%3A${scheme}%3A${value}`,
  };
}

/**
 * Validates Chorus Pro mandatory B2G requirements on a Factur-X invoice
 */
export function validateChorusProRequirements(invoice: InvoiceData): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  // Chorus Pro requirement 1: Buyer SIRET must be present and 14 digits
  const buyerSiret = invoice.buyer.siret ? String(invoice.buyer.siret).replace(/\s+/g, '') : '';
  if (!buyerSiret || buyerSiret.length !== 14) {
    issues.push({
      id: 'CHORUS_PRO_MISSING_SIRET',
      category: 'LEGAL_ID',
      severity: 'WARNING',
      ruleCode: 'CHORUS-R-01',
      message: 'Chorus Pro : Le SIRET de la structure publique cliente (14 chiffres) est obligatoire pour l’acheminement sur le portail public.',
      autoFixable: false,
    });
  } else {
    const siretRes = validateSiret(buyerSiret);
    if (!siretRes.valid) {
      issues.push({
        id: 'CHORUS_PRO_INVALID_SIRET',
        category: 'LEGAL_ID',
        severity: 'WARNING',
        ruleCode: 'CHORUS-R-02',
        message: `Chorus Pro : Le SIRET client "${buyerSiret}" est invalide (échec Luhn).`,
        autoFixable: false,
      });
    }
  }

  // Chorus Pro requirement 2: Check for BuyerOrderReferencedDocument (Engagement Juridique / Bon de commande)
  const rawXml = invoice.rawXml || '';
  const hasOrderRef =
    rawXml.includes('ram:BuyerOrderReferencedDocument') ||
    rawXml.includes('BuyerOrderReferencedDocument') ||
    (invoice as any).paymentTerms?.includes('EJ:') ||
    (invoice as any).paymentTerms?.includes('ENGAGEMENT:');

  if (!hasOrderRef) {
    issues.push({
      id: 'CHORUS_PRO_MISSING_EJ',
      category: 'MANDATORY_MENTION',
      severity: 'INFO',
      ruleCode: 'CHORUS-R-03',
      message: 'Chorus Pro : Numéro d’engagement juridique (EJ) ou bon de commande non détecté. Requis pour la plupart des collectivités et établissements publics.',
      autoFixable: true,
      fixSuggestion: 'Ajouter la référence d’engagement juridique dans les métadonnées de commande.',
    });
  }

  return issues;
}
