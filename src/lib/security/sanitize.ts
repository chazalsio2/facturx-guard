import path from 'path';

/**
 * Strict file sanitization, anti-XXE safeguards, and Path Traversal prevention
 */

export const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB
export const MAX_XML_STRING_LENGTH = 10 * 1024 * 1024; // 10 MB

/**
 * Sanitize a file name against Directory / Path Traversal attacks
 * e.g. ../../../etc/passwd -> passwd
 */
export function sanitizeFileName(rawName: string): string {
  if (!rawName) return 'facture.xml';
  const base = path.basename(rawName).trim();
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleaned.substring(0, 120) || 'facture.xml';
}

/**
 * Validates the file buffer against size, magic bytes, and XXE injections.
 */
export function validateFileHeader(buffer: Buffer): { valid: boolean; type: 'PDF' | 'XML' | null; error?: string } {
  if (buffer.length > MAX_FILE_SIZE) {
    return { valid: false, type: null, error: 'Fichier trop volumineux (max 15 Mo).' };
  }

  if (buffer.length < 4) {
    return { valid: false, type: null, error: 'Fichier vide ou corrompu.' };
  }

  // PDF Magic Bytes: %PDF- (0x25, 0x50, 0x44, 0x46)
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return { valid: true, type: 'PDF' };
  }

  // Deep XXE check across the entire buffer for XML content
  const fullText = buffer.toString('utf-8');

  // Check for any DOCTYPE with ENTITY or external SYSTEM/PUBLIC references
  if (/(<!DOCTYPE[\s\S]*?<!ENTITY[\s\S]*?>)/i.test(fullText) || /SYSTEM\s+["']/i.test(fullText) || /PUBLIC\s+["']/i.test(fullText)) {
    return {
      valid: false,
      type: null,
      error: 'Injection XXE détectée : Déclaration DTD/Entité externe interdite.',
    };
  }

  const trimmed = fullText.trim();
  if (
    trimmed.startsWith('<?xml') ||
    trimmed.includes('<rsm:CrossIndustryInvoice') ||
    trimmed.includes('<CrossIndustryInvoice') ||
    trimmed.includes('<Invoice')
  ) {
    return { valid: true, type: 'XML' };
  }

  return {
    valid: false,
    type: null,
    error: 'Format non reconnu. Seuls les fichiers PDF Factur-X ou XML CrossIndustryInvoice sont acceptés.',
  };
}

/**
 * Strips and neutralizes any DTD / entity injections from raw XML string
 */
export function sanitizeXmlString(xml: string): string {
  if (!xml || xml.length > MAX_XML_STRING_LENGTH) {
    throw new Error('Contenu XML invalide ou dépassant la taille autorisée (10 Mo).');
  }

  // If external references (SYSTEM / PUBLIC) are present, strictly block
  if (/SYSTEM\s+["']/i.test(xml) || /PUBLIC\s+["']/i.test(xml)) {
    throw new Error('Injection XXE bloquée : Les entités externes SYSTEM/PUBLIC sont strictement interdites.');
  }

  // Strip all DOCTYPE blocks and internal ENTITY tags safely
  let sanitized = xml.replace(/<!DOCTYPE[\s\S]*?>/gi, '');
  sanitized = sanitized.replace(/<!ENTITY[\s\S]*?>/gi, '');
  sanitized = sanitized.replace(/<\?xml-stylesheet[\s\S]*?\?>/gi, '');

  return sanitized.trim();
}
