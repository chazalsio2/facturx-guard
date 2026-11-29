import { NextRequest, NextResponse } from 'next/server';
import { generateFacturXXml, repairInvoiceData, attachXmlToPdf } from '@/lib/facturx/repair';
import { InvoiceData } from '@/lib/facturx/types';
import { validateFileHeader } from '@/lib/security/sanitize';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || '';

    // Mode A: JSON payload with InvoiceData
    if (contentType.includes('application/json')) {
      const body = await req.json();
      const invoiceData = body.invoiceData as InvoiceData;

      if (!invoiceData) {
        return NextResponse.json({ error: 'Données de facture manquantes.' }, { status: 400 });
      }

      const { repaired, repairsApplied } = repairInvoiceData(invoiceData);
      const repairedXml = generateFacturXXml(repaired);

      return NextResponse.json({
        success: true,
        repaired,
        repairsApplied,
        xml: repairedXml,
      });
    }

    // Mode B: Multipart form-data with original PDF to attach repaired XML
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;
      const invoiceDataRaw = formData.get('invoiceData') as string | null;

      if (!file || !invoiceDataRaw) {
        return NextResponse.json(
          { error: 'Fichier PDF ou données de facture manquants.' },
          { status: 400 }
        );
      }

      const invoiceData = JSON.parse(invoiceDataRaw) as InvoiceData;
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const headerCheck = validateFileHeader(buffer);
      if (!headerCheck.valid || headerCheck.type !== 'PDF') {
        return NextResponse.json(
          { error: 'Le fichier transmis pour réparation doit être un PDF.' },
          { status: 400 }
        );
      }

      const { repaired, repairsApplied } = repairInvoiceData(invoiceData);
      const repairedXml = generateFacturXXml(repaired);
      const updatedPdf = await attachXmlToPdf(buffer, repairedXml);

      return new NextResponse(new Uint8Array(updatedPdf), {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="repaired-${file.name}"`,
          'X-Repairs-Count': String(repairsApplied.length),
        },
      });
    }

    return NextResponse.json({ error: 'Content-Type non supporté.' }, { status: 400 });
  } catch (err: any) {
    console.error('Repair error:', err);
    return NextResponse.json(
      { error: `Erreur lors de la réparation : ${err.message}` },
      { status: 500 }
    );
  }
}
