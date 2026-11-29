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

    return db.getUserById(payload.userId);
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
        return db.getUserById(payload.userId);
      }
    }

    // 2. Check Authorization Bearer (session token)
    const authHeader = req.headers.get('authorization') || '';
    if (authHeader.startsWith('Bearer ')) {
      const bearerToken = authHeader.slice(7).trim();
      const payload = verifySessionToken(bearerToken);
      if (payload) {
        return db.getUserById(payload.userId);
      }
    }

    return null;
  } catch (err) {
    return null;
  }
}
