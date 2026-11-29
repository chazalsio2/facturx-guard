import { NextRequest, NextResponse } from 'next/server';
import { hashApiKey } from '@/lib/auth/security';
import { db } from '@/lib/auth/db';
import { validateFileHeader } from '@/lib/security/sanitize';
import { extractXmlFromPdf, parseFacturXXml } from '@/lib/facturx/parser';
import { validateInvoice } from '@/lib/facturx/validator';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Public B2B Invoicing Compliance API v1
 * Authentication: Authorization: Bearer fx_live_...
 */
export async function POST(req: NextRequest) {
  try {
    // 1. Verify API Key
    const authHeader = req.headers.get('authorization') || '';
    if (!authHeader.startsWith('Bearer fx_live_')) {
      return NextResponse.json(
        {
          error:
            'Authentification requise. Fournissez votre clé API via le header Authorization: Bearer fx_live_...',
        },
        { status: 401 }
      );
    }

    const rawApiKey = authHeader.replace(/^Bearer\s+/i, '').trim();
    const keyHash = hashApiKey(rawApiKey);
    const keyRecord = db.getApiKeyByHash(keyHash);

    if (!keyRecord) {
      return NextResponse.json(
        { error: 'Clé d’API invalide ou révoquée.' },
        { status: 401 }
      );
    }

    const user = db.getUserById(keyRecord.userId);
    if (!user) {
      return NextResponse.json({ error: 'Compte associé introuvable.' }, { status: 401 });
    }

    // Increment API key usage & user audit count
    db.incrementApiKeyUsage(keyRecord.id);
    db.incrementAuditCount(user.id);

    // 2. Parse file payload (supports multipart/form-data or raw XML/PDF body)
    let buffer: Buffer;
    let fileName = 'api_document';

    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;
      if (!file) {
        return NextResponse.json(
          { error: 'Champ "file" manquant dans le formulaire multipart.' },
          { status: 400 }
        );
      }
      fileName = file.name;
      buffer = Buffer.from(await file.arrayBuffer());
    } else {
      buffer = Buffer.from(await req.arrayBuffer());
    }

    // 3. File validation & Anti-XXE
    const headerCheck = validateFileHeader(buffer);
    if (!headerCheck.valid || !headerCheck.type) {
      return NextResponse.json(
        { error: headerCheck.error || 'Format de document invalide.' },
        { status: 400 }
      );
    }

    let xmlContent = '';
    const fileType = headerCheck.type === 'PDF' ? 'PDF_A3' : 'XML';

    if (headerCheck.type === 'PDF') {
      const extracted = await extractXmlFromPdf(buffer);
      if (!extracted) {
        return NextResponse.json(
          {
            error:
              'Aucune pièce jointe Factur-X / XML trouvée dans ce PDF. Format hybride PDF/A-3 manquant.',
            isValid: false,
            complianceLevel: 'REJET_DGFiP',
          },
          { status: 422 }
        );
      }
      xmlContent = extracted.xml;
    } else {
      xmlContent = buffer.toString('utf-8');
    }

    // 4. Parse & Validate
    const invoiceData = parseFacturXXml(xmlContent);
    const report = validateInvoice(invoiceData, fileName, fileType);

    // Log audit in database
    db.logAudit({
      id: crypto.randomUUID(),
      userId: user.id,
      fileName,
      fileType,
      isValid: report.isValid,
      score: report.score,
      complianceLevel: report.complianceLevel,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json(
      {
        success: true,
        report,
      },
      { status: report.isValid ? 200 : 422 }
    );
  } catch (err: any) {
    console.error('B2B API Error:', err);
    return NextResponse.json(
      { error: `Erreur interne API : ${err.message}` },
      { status: 500 }
    );
  }
}
