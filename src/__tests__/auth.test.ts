import { describe, it, expect } from 'vitest';
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  generateApiKey,
  hashApiKey,
} from '../lib/auth/security';

describe('Authentication & Cryptographic Security', () => {
  it('hashes password with salt and verifies successfully', () => {
    const password = 'SuperSecretPassword2026!';
    const hash = hashPassword(password);

    expect(hash).toContain(':');
    expect(verifyPassword(password, hash)).toBe(true);
    expect(verifyPassword('WrongPassword123!', hash)).toBe(false);
  });

  it('signs and verifies session tokens via HMAC-SHA256', () => {
    const payload = {
      userId: 'usr_test123',
      email: 'compta@cabinet-test.fr',
      companyName: 'Cabinet Audit SARL',
      plan: 'CABINET' as const,
    };

    const token = signSessionToken(payload);
    expect(token).toContain('.');

    const decoded = verifySessionToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.userId).toBe(payload.userId);
    expect(decoded?.email).toBe(payload.email);
    expect(decoded?.plan).toBe('CABINET');

    // Tampered token test
    const tampered = token.slice(0, -4) + 'abcd';
    expect(verifySessionToken(tampered)).toBeNull();
  });

  it('generates secure B2B API keys and hashes them consistently', () => {
    const { key, hash, prefix } = generateApiKey();

    expect(key).toMatch(/^fx_live_[a-f0-9]{48}$/);
    expect(prefix).toMatch(/^fx_live_/);
    expect(hash).toHaveLength(64);

    const recomputedHash = hashApiKey(key);
    expect(recomputedHash).toBe(hash);
  });
});
