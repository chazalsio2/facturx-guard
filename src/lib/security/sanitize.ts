/**
 * Strict file sanitization and anti-XXE safeguards
 */

export const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB

export function validateFileHeader(buffer: Buffer): { valid: boolean; type: 'PDF' | 'XML' | null; error?: string } {
  if (buffer.length > MAX_FILE_SIZE) {
    return { valid: false, type: null, error: 'Fichier trop volumineux (max 15 Mo).' };
  }

  // PDF Magic Bytes: %PDF- (0x25, 0x50, 0x44, 0x46)
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return { valid: true, type: 'PDF' };
  }

  // XML Header or tag check: <?xml or starts with whitespace then <
  const textPrefix = buffer.subarray(0, Math.min(buffer.length, 500)).toString('utf-8').trim();
  if (textPrefix.startsWith('<?xml') || textPrefix.startsWith('<rsm:CrossIndustryInvoice') || textPrefix.startsWith('<CrossIndustryInvoice')) {
    // Anti-XXE verification: reject if DOCTYPE with ENTITY or SYSTEM/PUBLIC is present
    if (/(<!DOCTYPE[\s\S]*?<!ENTITY[\s\S]*?>)/i.test(textPrefix) || /SYSTEM\s+["'][^"']+["']/i.test(textPrefix)) {
      return { valid: false, type: null, error: 'Injection XXE détectée: Déclaration DTD/Entité externe interdite.' };
    }
    return { valid: true, type: 'XML' };
  }

  return { valid: false, type: null, error: 'Format invalide. Seuls les fichiers PDF Factur-X ou XML CrossIndustryInvoice sont acceptés.' };
}

export function sanitizeXmlString(xml: string): string {
  // Strip dangerous DTD / entities before passing to parser
  let sanitized = xml.replace(/<!DOCTYPE[\s\S]*?\]>/gi, '');
  sanitized = sanitized.replace(/<!ENTITY[\s\S]*?>/gi, '');
  return sanitized;
}
