import { describe, it, expect } from 'vitest';
import { db } from '../lib/auth/db';
import { verifyPassword } from '../lib/auth/security';
import { SEED_USERS } from '../lib/auth/seedData';

describe('Seed Data & Multi-Tenant Enterprise Database', () => {
  it('should load all 11 seed users (including super-admin)', () => {
    expect(SEED_USERS).toHaveLength(11);

    for (const seedUser of SEED_USERS) {
      const dbUser = db.getUserByEmail(seedUser.email);
      expect(dbUser).toBeDefined();
      expect(dbUser?.email).toBe(seedUser.email.toLowerCase());
      expect(dbUser?.companyName).toBe(seedUser.companyName);
      expect(dbUser?.plan).toBe(seedUser.plan);

      // Verify password
      const passwordMatches = verifyPassword('Facturx2026!', dbUser!.passwordHash);
      expect(passwordMatches).toBe(true);

      // Verify saved invoices for regular test accounts
      if (seedUser.role !== 'ADMIN') {
        const invoices = db.getSavedInvoicesByUserId(dbUser!.id);
        expect(invoices.length).toBeGreaterThanOrEqual(1);
        const firstInvoice = invoices[0];
        expect(firstInvoice).toBeDefined();
        if (firstInvoice) {
          expect(firstInvoice.xmlContent).toBeDefined();
          expect(firstInvoice.score).toBeGreaterThanOrEqual(90);
        }
      }
    }

    // Verify Super-Admin explicitly
    const admin = db.getUserByEmail('admin@facturx-guard.com');
    expect(admin).toBeDefined();
    expect(admin?.role).toBe('ADMIN');
  });

  it('should distinguish plans correctly across users', () => {
    const cabinetUsers = SEED_USERS.filter((u) => u.plan === 'CABINET');
    const proUsers = SEED_USERS.filter((u) => u.plan === 'PRO');
    const freeUsers = SEED_USERS.filter((u) => u.plan === 'FREE');

    expect(cabinetUsers.length).toBe(4); // 3 companies + 1 super-admin
    expect(proUsers.length).toBe(4);
    expect(freeUsers.length).toBe(3);
  });
});
