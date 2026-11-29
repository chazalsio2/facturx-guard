import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserFromRequest } from '@/lib/auth/session';
import { generateApiKey } from '@/lib/auth/security';
import { db, ApiKeyRecord } from '@/lib/auth/db';
import crypto from 'crypto';

export async function GET(req: NextRequest) {
  const user = getCurrentUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  const keys = db.getApiKeysByUserId(user.id);
  // Return keys with prefix only (secret is never returned again)
  return NextResponse.json({
    keys: keys.map((k) => ({
      id: k.id,
      name: k.name,
      prefix: k.keyPrefix,
      createdAt: k.createdAt,
      lastUsedAt: k.lastUsedAt,
      requestCount: k.requestCount,
    })),
  });
}

export async function POST(req: NextRequest) {
  const user = getCurrentUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  if (user.plan === 'FREE') {
    return NextResponse.json(
      { error: 'L’accès API nécessite un abonnement Pack PME ou Cabinet.' },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const name = body.name || `Clé API ${new Date().toLocaleDateString('fr-FR')}`;

  const { key, hash, prefix } = generateApiKey();
  const apiKeyRecord: ApiKeyRecord = {
    id: crypto.randomUUID(),
    userId: user.id,
    name: name.trim(),
    keyPrefix: prefix,
    keyHash: hash,
    createdAt: new Date().toISOString(),
    requestCount: 0,
  };

  db.createApiKey(apiKeyRecord);

  // Key is returned only ONCE upon creation
  return NextResponse.json(
    {
      success: true,
      apiKey: key,
      record: {
        id: apiKeyRecord.id,
        name: apiKeyRecord.name,
        prefix: apiKeyRecord.keyPrefix,
        createdAt: apiKeyRecord.createdAt,
      },
      message: 'Conservez cette clé en lieu sûr. Elle ne sera plus jamais affichée.',
    },
    { status: 201 }
  );
}

export async function DELETE(req: NextRequest) {
  const user = getCurrentUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const keyId = searchParams.get('id');

  if (!keyId) {
    return NextResponse.json({ error: 'ID de clé manquant.' }, { status: 400 });
  }

  const deleted = db.deleteApiKey(keyId, user.id);
  if (!deleted) {
    return NextResponse.json({ error: 'Clé non trouvée ou non autorisée.' }, { status: 404 });
  }

  return NextResponse.json({ success: true, message: 'Clé révoquée avec succès.' });
}
