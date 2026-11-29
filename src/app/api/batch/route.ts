import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserFromRequest } from '@/lib/auth/session';
import { validateFileHeader } from '@/lib/security/sanitize';
import { extractXmlFromPdf, parseFacturXXml } from '@/lib/facturx/parser';
import { validateInvoice } from '@/lib/facturx/validator';
import { repairInvoiceData, generateFacturXXml } from '@/lib/facturx/repair';
import { db } from '@/lib/auth/db';
import crypto from 'crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const user = getCurrentUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }

    const formData = await req.formData();
    const files = formData.getAll('files') as File[];
    const autoFix = formData.get('autoFix') === 'true';

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'Aucun fichier transmis pour le lot.' }, { status: 400 });
    }

    const results = [];
    let totalScore = 0;
    let totalErrors = 0;

    for (const file of files) {
      try {
        const buffer = Buffer.from(await file.arrayBuffer());
        const headerCheck = validateFileHeader(buffer);

        if (!headerCheck.valid || !headerCheck.type) {
          results.push({
            fileName: file.name,
            isValid: false,
            error: headerCheck.error || 'Format non reconnu.',
            score: 0,
            complianceLevel: 'NON_CONFORME',
            repairsCount: 0,
          });
          continue;
        }

        let xmlContent = '';
        if (headerCheck.type === 'PDF') {
          const extracted = await extractXmlFromPdf(buffer);
          if (!extracted) {
            results.push({
              fileName: file.name,
              isValid: false,
              error: 'Pas de Factur-X XML trouvé dans ce PDF hybride.',
              score: 0,
              complianceLevel: 'NON_CONFORME',
              repairsCount: 0,
            });
            continue;
          }
          xmlContent = extracted.xml;
        } else {
          xmlContent = buffer.toString('utf-8');
        }

        const invoiceData = parseFacturXXml(xmlContent);
        const report = validateInvoice(invoiceData, file.name, headerCheck.type === 'PDF' ? 'PDF_A3' : 'XML');

        let repairedXml = null;
        let repairsCount = 0;

        if (autoFix && report.stats.autoFixableCount > 0) {
          try {
            const { repaired, repairsApplied } = repairInvoiceData(invoiceData);
            repairedXml = generateFacturXXml(repaired);
            repairsCount = repairsApplied.length;
          } catch (repairErr) {
            // keep original
          }
        }

        db.logAudit({
          id: crypto.randomUUID(),
          userId: user.id,
          fileName: file.name,
          fileType: headerCheck.type,
          isValid: report.isValid,
          score: report.score,
          complianceLevel: report.complianceLevel,
          createdAt: new Date().toISOString(),
        });

        totalScore += report.score;
        totalErrors += report.stats.errorsCount;

        results.push({
          fileName: file.name,
          isValid: report.isValid,
          score: report.score,
          complianceLevel: report.complianceLevel,
          errorsCount: report.stats.errorsCount,
          warningsCount: report.stats.warningsCount,
          autoFixableCount: report.stats.autoFixableCount,
          issues: report.issues,
          repairedXml,
          repairsCount,
        });

        db.incrementAuditCount(user.id);
      } catch (fileErr: any) {
        results.push({
          fileName: file.name,
          isValid: false,
          error: fileErr.message || 'Erreur lors du traitement de ce document.',
          score: 0,
          complianceLevel: 'NON_CONFORME',
          repairsCount: 0,
        });
      }
    }

    const averageScore = files.length > 0 ? Math.round(totalScore / files.length) : 0;

    return NextResponse.json({
      success: true,
      filesProcessed: files.length,
      averageScore,
      totalErrors,
      results,
    });
  } catch (err: any) {
    console.error('Batch audit error:', err);
    return NextResponse.json({ error: `Erreur lors du traitement par lot : ${err.message}` }, { status: 500 });
  }
}
