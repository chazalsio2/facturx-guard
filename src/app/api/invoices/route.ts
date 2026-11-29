import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserFromRequest } from '@/lib/auth/session';
import { db, SavedInvoice } from '@/lib/auth/db';
import { sanitizeFileName, sanitizeXmlString, MAX_XML_STRING_LENGTH } from '@/lib/security/sanitize';
import crypto from 'crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const user = getCurrentUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  const invoices = db.getSavedInvoicesByUserId(user.id);
  return NextResponse.json({ success: true, invoices });
}

export async function POST(req: NextRequest) {
  const user = getCurrentUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { fileName, fileType, score, complianceLevel, grandTotal, currency, xmlContent } = body;

    if (!fileName) {
      return NextResponse.json({ error: 'Nom de fichier requis.' }, { status: 400 });
    }

    const cleanFileName = sanitizeFileName(fileName);
    let cleanXml: string | undefined = undefined;

    if (xmlContent) {
      if (typeof xmlContent !== 'string' || xmlContent.length > MAX_XML_STRING_LENGTH) {
        return NextResponse.json({ error: 'Contenu XML trop volumineux ou invalide.' }, { status: 400 });
      }
      try {
        cleanXml = sanitizeXmlString(xmlContent);
      } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 400 });
      }
    }

    const newInvoice: SavedInvoice = {
      id: crypto.randomUUID(),
      userId: user.id,
      fileName: cleanFileName,
      fileType: fileType === 'PDF' ? 'PDF' : 'XML',
      score: typeof score === 'number' && score >= 0 && score <= 100 ? score : 100,
      complianceLevel: complianceLevel || 'TOTALEMENT_CONFORME',
      grandTotal: typeof grandTotal === 'number' ? grandTotal : 0,
      currency: typeof currency === 'string' && currency.length === 3 ? currency.toUpperCase() : 'EUR',
      xmlContent: cleanXml,
      createdAt: new Date().toISOString(),
    };

    db.saveInvoice(newInvoice);

    return NextResponse.json({
      success: true,
      invoice: newInvoice,
      message: 'Facture sauvegardée avec succès dans votre espace.',
    }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erreur lors de la sauvegarde.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const user = getCurrentUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const invoiceId = searchParams.get('id');

  if (!invoiceId) {
    return NextResponse.json({ error: 'ID de facture manquant.' }, { status: 400 });
  }

  const deleted = db.deleteSavedInvoice(invoiceId, user.id);
  if (!deleted) {
    return NextResponse.json({ error: 'Facture introuvable ou non autorisée.' }, { status: 404 });
  }

  return NextResponse.json({
    success: true,
    message: 'Facture supprimée définitivement avec succès.',
  });
}
