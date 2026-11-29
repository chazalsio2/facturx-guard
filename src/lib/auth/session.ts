import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import { verifySessionToken, SessionPayload } from './security';
import { db, User } from './db';

export const SESSION_COOKIE_NAME = 'fx_session';

export async function getCurrentUser(): Promise<User | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = verifySessionToken(token);
    if (!payload) return null;

    const userFromDb = db.getUserById(payload.userId);
    if (userFromDb) return userFromDb;

    // Resilient serverless fallback: reconstruct authenticated user directly from cryptographically signed JWT
    return {
      id: payload.userId,
      email: payload.email,
      companyName: payload.companyName,
      plan: payload.plan,
      createdAt: new Date().toISOString(),
      auditsCount: 0,
      passwordHash: '',
    };
  } catch (err) {
    return null;
  }
}

export function getCurrentUserFromRequest(req: NextRequest): User | null {
  try {
    // 1. Check Cookie
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      const payload = verifySessionToken(token);
      if (payload) {
        const userFromDb = db.getUserById(payload.userId);
        if (userFromDb) return userFromDb;

        return {
          id: payload.userId,
          email: payload.email,
          companyName: payload.companyName,
          plan: payload.plan,
          createdAt: new Date().toISOString(),
          auditsCount: 0,
          passwordHash: '',
        };
      }
    }

    // 2. Check Authorization Bearer (session token)
    const authHeader = req.headers.get('authorization') || '';
    if (authHeader.startsWith('Bearer ')) {
      const bearerToken = authHeader.slice(7).trim();
      const payload = verifySessionToken(bearerToken);
      if (payload) {
        const userFromDb = db.getUserById(payload.userId);
        if (userFromDb) return userFromDb;

        return {
          id: payload.userId,
          email: payload.email,
          companyName: payload.companyName,
          plan: payload.plan,
          createdAt: new Date().toISOString(),
          auditsCount: 0,
          passwordHash: '',
        };
      }
    }

    return null;
  } catch (err) {
    return null;
  }
}
