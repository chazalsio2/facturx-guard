import { NextRequest, NextResponse } from 'next/server';
import { extractXmlFromPdf, parseFacturXXml } from '@/lib/facturx/parser';
import { validateInvoice } from '@/lib/facturx/validator';
import { validateFileHeader } from '@/lib/security/sanitize';
import { getCurrentUserFromRequest } from '@/lib/auth/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { error: 'Aucun fichier transmis dans la requête.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 1. Strict File Security & Magic Byte Checks
    const headerCheck = validateFileHeader(buffer);
    if (!headerCheck.valid || !headerCheck.type) {
      return NextResponse.json(
        { error: headerCheck.error || 'Type de fichier non autorisé.' },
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
              'Aucune pièce jointe Factur-X / XML trouvée dans ce PDF. Assurez-vous qu’il s’agit bien d’un PDF Factur-X hybride (contenant factur-x.xml).',
            isHybridMissing: true,
          },
          { status: 422 }
        );
      }
      xmlContent = extracted.xml;
    } else {
      xmlContent = buffer.toString('utf-8');
    }

    // 2. Parse Factur-X CrossIndustryInvoice
    const invoiceData = parseFacturXXml(xmlContent);

    // 3. Validate against European EN16931 & French DGFiP 2026 rules
    const report = validateInvoice(invoiceData, file.name, fileType);

    // Asynchronously notify user if errors were detected and user is authenticated
    try {
      const user = getCurrentUserFromRequest(req);
      if (user && report.stats?.errorsCount > 0) {
        import('@/lib/email/service').then(({ sendEmail, getAuditAlertEmailHtml }) => {
          sendEmail({
            to: user.email,
            subject: `⚠️ Alerte Factur-X : Anomalies détectées sur ${file.name}`,
            html: getAuditAlertEmailHtml(user.companyName, file.name, report.score, report.stats.errorsCount),
          }).catch(() => {});
        });
      }
    } catch (e) {
      // Non-blocking notification
    }

    return NextResponse.json(report, { status: 200 });
  } catch (err: any) {
    console.error('Validation error:', err);
    return NextResponse.json(
      { error: `Erreur interne lors de l'analyse : ${err.message || 'Erreur inconnue'}` },
      { status: 500 }
    );
  }
}
