import { NextRequest, NextResponse } from 'next/server';
import { validatePeppolParticipant } from '@/lib/facturx/validators/connectors';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const identifier = searchParams.get('id') || searchParams.get('siren') || searchParams.get('siret');

  if (!identifier) {
    return NextResponse.json(
      { error: 'Paramètre id, siren ou siret requis (ex: /api/connectors/peppol?id=0009:843234567).' },
      { status: 400 }
    );
  }

  const result = validatePeppolParticipant(identifier);
  return NextResponse.json({
    success: result.valid,
    participant: result,
  });
}
