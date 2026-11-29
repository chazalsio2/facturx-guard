/**
 * French SIREN / SIRET & European VAT Validation algorithms
 */

/**
 * Standard Luhn algorithm
 */
export function verifyLuhn(value: string | number): boolean {
  const digits = String(value ?? '').replace(/\s+/g, '');
  if (!/^\d+$/.test(digits)) return false;

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits.charAt(i), 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

/**
 * Validate SIREN (9 digits)
 */
export function validateSiren(siren: string | number): { valid: boolean; formatted: string; reason?: string } {
  const clean = String(siren ?? '').replace(/[^0-9]/g, '');
  if (clean.length !== 9) {
    return { valid: false, formatted: clean, reason: 'Un SIREN doit comporter exactement 9 chiffres.' };
  }
  if (!verifyLuhn(clean)) {
    return { valid: false, formatted: clean, reason: 'Somme de contrôle Luhn invalide pour le SIREN.' };
  }
  return { valid: true, formatted: clean };
}

/**
 * Validate SIRET (14 digits: 9 SIREN + 5 NIC)
 */
export function validateSiret(siret: string | number): { valid: boolean; formatted: string; reason?: string } {
  const clean = String(siret ?? '').replace(/[^0-9]/g, '');
  if (clean.length !== 14) {
    return { valid: false, formatted: clean, reason: 'Un SIRET doit comporter exactement 14 chiffres.' };
  }

  // Special case: La Poste NIC can have specific rules, but standard French SIRET follows Luhn
  if (!verifyLuhn(clean)) {
    // Check if it's La Poste (SIREN 356000000)
    if (clean.startsWith('356000000')) {
      let sum = 0;
      for (let i = 0; i < 14; i++) {
        sum += parseInt(clean.charAt(i), 10);
      }
      if (sum % 5 === 0) {
        return { valid: true, formatted: clean };
      }
    }
    return { valid: false, formatted: clean, reason: 'Somme de contrôle Luhn invalide pour le SIRET.' };
  }

  return { valid: true, formatted: clean };
}

/**
 * Validate French intra-community VAT (TVA Intracommunautaire)
 * Format: FR + 2 characters (keys) + 9 digits SIREN
 * Key check: Key = (12 + 3 * (SIREN % 97)) % 97
 */
export function validateFrenchVat(vat: string | number): { valid: boolean; formatted: string; reason?: string } {
  const clean = String(vat ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!clean.startsWith('FR')) {
    return { valid: false, formatted: clean, reason: 'Le numéro de TVA français doit commencer par FR.' };
  }

  if (clean.length !== 13) {
    return { valid: false, formatted: clean, reason: 'Le numéro de TVA français doit contenir FR suivi de 11 caractères.' };
  }

  const keyPart = clean.slice(2, 4);
  const sirenPart = clean.slice(4);

  if (!/^\d{9}$/.test(sirenPart)) {
    return { valid: false, formatted: clean, reason: 'Le SIREN contenu dans la TVA doit être composé de 9 chiffres.' };
  }

  // If the key is numeric
  if (/^\d{2}$/.test(keyPart)) {
    const key = parseInt(keyPart, 10);
    const siren = parseInt(sirenPart, 10);
    const expectedKey = (12 + 3 * (siren % 97)) % 97;

    if (key !== expectedKey) {
      return {
        valid: false,
        formatted: clean,
        reason: `Clé de TVA invalide (obtenu: ${keyPart}, attendu: ${expectedKey.toString().padStart(2, '0')}).`,
      };
    }
  }

  return { valid: true, formatted: clean };
}

/**
 * Auto-generate French VAT from SIREN
 */
export function generateFrenchVat(siren: string | number): string {
  const clean = String(siren ?? '').replace(/[^0-9]/g, '');
  if (clean.length !== 9) return '';
  const sirenNum = parseInt(clean, 10);
  const key = (12 + 3 * (sirenNum % 97)) % 97;
  return `FR${key.toString().padStart(2, '0')}${clean}`;
}
