import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserFromRequest } from '@/lib/auth/session';
import { db, SavedInvoice } from '@/lib/auth/db';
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

    const newInvoice: SavedInvoice = {
      id: crypto.randomUUID(),
      userId: user.id,
      fileName,
      fileType: fileType || 'XML',
      score: score !== undefined ? score : 100,
      complianceLevel: complianceLevel || 'TOTALEMENT_CONFORME',
      grandTotal: grandTotal || 0,
      currency: currency || 'EUR',
      xmlContent: xmlContent || undefined,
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
