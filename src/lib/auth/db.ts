import fs from 'fs';
import path from 'path';
import os from 'os';
import { SEED_USERS, SEED_INVOICES, SEED_FEEDBACKS } from './seedData';

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  companyName: string;
  siren?: string;
  plan: 'FREE' | 'PRO' | 'CABINET';
  role?: 'ADMIN' | 'USER';
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  createdAt: string;
  auditsCount: number;
}

export interface FeedbackRecord {
  id: string;
  userId: string;
  userEmail: string;
  companyName: string;
  title: string;
  category: 'FEATURE' | 'AMELIORATION' | 'BUG' | 'AUTRE';
  message: string;
  status: 'NOUVEAU' | 'EN_COURS' | 'VALIDE';
  createdAt: string;
}

export interface ApiKeyRecord {
  id: string;
  userId: string;
  name: string;
  keyPrefix: string;
  keyHash: string;
  createdAt: string;
  lastUsedAt?: string;
  requestCount: number;
}

export interface AuditRecord {
  id: string;
  userId: string;
  fileName: string;
  fileType: string;
  isValid: boolean;
  score: number;
  complianceLevel: string;
  createdAt: string;
}

export interface SavedInvoice {
  id: string;
  userId: string;
  fileName: string;
  fileType: string;
  score: number;
  complianceLevel: string;
  grandTotal: number;
  currency: string;
  xmlContent?: string;
  createdAt: string;
}

interface DatabaseSchema {
  users: Record<string, User>; // key: userId
  usersByEmail: Record<string, string>; // email -> userId
  apiKeys: Record<string, ApiKeyRecord>; // key: apiKeyId
  apiKeysByHash: Record<string, string>; // hash -> apiKeyId
  audits: AuditRecord[];
  savedInvoices: Record<string, SavedInvoice>; // key: invoiceId
  feedbacks: Record<string, FeedbackRecord>; // key: feedbackId
}

const isServerless = !!(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DB_DIR = isServerless
  ? path.join(os.tmpdir(), 'facturx_data')
  : path.join(process.cwd(), '.data');
const DB_FILE = path.join(DB_DIR, 'db.json');

function seedDefaults(schema: DatabaseSchema): DatabaseSchema {
  if (!schema.users) schema.users = {};
  if (!schema.usersByEmail) schema.usersByEmail = {};
  if (!schema.savedInvoices) schema.savedInvoices = {};
  if (!schema.audits) schema.audits = [];
  if (!schema.apiKeys) schema.apiKeys = {};
  if (!schema.apiKeysByHash) schema.apiKeysByHash = {};
  if (!schema.feedbacks) schema.feedbacks = {};

  for (const u of SEED_USERS) {
    if (!schema.users[u.id]) {
      schema.users[u.id] = u;
      schema.usersByEmail[u.email.toLowerCase().trim()] = u.id;
    }
  }

  for (const inv of SEED_INVOICES) {
    if (!schema.savedInvoices[inv.id]) {
      schema.savedInvoices[inv.id] = inv;
    }
  }

  for (const fb of SEED_FEEDBACKS) {
    if (!schema.feedbacks[fb.id]) {
      schema.feedbacks[fb.id] = fb;
    }
  }

  return schema;
}

function initDb(): DatabaseSchema {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }

    if (fs.existsSync(DB_FILE)) {
      try {
        const content = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(content);
        return seedDefaults(parsed);
      } catch (e) {
        // Re-init if corrupt
      }
    }
  } catch (err) {
    console.warn('Filesystem access warning:', err);
  }

  const initialDb: DatabaseSchema = seedDefaults({
    users: {},
    usersByEmail: {},
    apiKeys: {},
    apiKeysByHash: {},
    audits: [],
    savedInvoices: {},
    feedbacks: {},
  });

  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), 'utf-8');
  } catch (err) {
    // In-memory fallback
  }

  return initialDb;
}

const globalForDb = globalThis as unknown as {
  facturxDb?: DatabaseSchema;
  facturxMtime?: number;
};

function getDb(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const stat = fs.statSync(DB_FILE);
      if (!globalForDb.facturxDb || stat.mtimeMs > (globalForDb.facturxMtime || 0)) {
        const content = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(content);
        globalForDb.facturxDb = seedDefaults(parsed);
        globalForDb.facturxMtime = stat.mtimeMs;
      }
    }
  } catch (err) {
    // fallback to in-memory
  }

  if (!globalForDb.facturxDb) {
    globalForDb.facturxDb = initDb();
    globalForDb.facturxMtime = Date.now();
  }

  return globalForDb.facturxDb;
}

function persistDb(): void {
  if (globalForDb.facturxDb) {
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(globalForDb.facturxDb, null, 2), 'utf-8');
      globalForDb.facturxMtime = Date.now();
    } catch (err) {
      // Kept in memory safely
    }
  }
}

export const db = {
  // Users
  getUserById(id: string): User | null {
    return getDb().users[id] || null;
  },

  getUserByEmail(email: string): User | null {
    const normalized = email.toLowerCase().trim();
    const userId = getDb().usersByEmail[normalized];
    if (!userId) return null;
    return getDb().users[userId] || null;
  },

  createUser(user: User): User {
    const normalized = user.email.toLowerCase().trim();
    getDb().users[user.id] = user;
    getDb().usersByEmail[normalized] = user.id;
    persistDb();
    return user;
  },

  updateUser(id: string, updates: Partial<User>): User | null {
    const user = getDb().users[id];
    if (!user) return null;
    Object.assign(user, updates);
    persistDb();
    return user;
  },

  incrementAuditCount(id: string): void {
    const user = getDb().users[id];
    if (user) {
      user.auditsCount = (user.auditsCount || 0) + 1;
      persistDb();
    }
  },

  // API Keys
  createApiKey(record: ApiKeyRecord): ApiKeyRecord {
    getDb().apiKeys[record.id] = record;
    getDb().apiKeysByHash[record.keyHash] = record.id;
    persistDb();
    return record;
  },

  getApiKeyByHash(keyHash: string): ApiKeyRecord | null {
    const keyId = getDb().apiKeysByHash[keyHash];
    if (!keyId) return null;
    return getDb().apiKeys[keyId] || null;
  },

  getApiKeysByUserId(userId: string): ApiKeyRecord[] {
    return Object.values(getDb().apiKeys).filter((k) => k.userId === userId);
  },

  deleteApiKey(keyId: string, userId: string): boolean {
    const key = getDb().apiKeys[keyId];
    if (!key || key.userId !== userId) return false;
    delete getDb().apiKeysByHash[key.keyHash];
    delete getDb().apiKeys[keyId];
    persistDb();
    return true;
  },

  incrementApiKeyUsage(keyId: string): void {
    const key = getDb().apiKeys[keyId];
    if (key) {
      key.requestCount = (key.requestCount || 0) + 1;
      key.lastUsedAt = new Date().toISOString();
      persistDb();
    }
  },

  // Audits
  logAudit(audit: AuditRecord): void {
    getDb().audits.unshift(audit);
    // Keep last 500 records
    if (getDb().audits.length > 500) {
      getDb().audits = getDb().audits.slice(0, 500);
    }
    persistDb();
  },

  getAuditsByUserId(userId: string): AuditRecord[] {
    return getDb().audits.filter((a) => a.userId === userId);
  },

  // Saved Invoices
  saveInvoice(record: SavedInvoice): SavedInvoice {
    if (!getDb().savedInvoices) getDb().savedInvoices = {};
    getDb().savedInvoices[record.id] = record;
    persistDb();
    return record;
  },

  getSavedInvoicesByUserId(userId: string): SavedInvoice[] {
    if (!getDb().savedInvoices) return [];
    return Object.values(getDb().savedInvoices)
      .filter((inv) => inv.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  deleteSavedInvoice(invoiceId: string, userId: string): boolean {
    if (!getDb().savedInvoices) return false;
    const inv = getDb().savedInvoices[invoiceId];
    if (!inv || inv.userId !== userId) return false;
    delete getDb().savedInvoices[invoiceId];
    persistDb();
    return true;
  },

  // Admin & User Management
  getAllUsers(): User[] {
    return Object.values(getDb().users).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  updateUserPlan(userId: string, plan: 'FREE' | 'PRO' | 'CABINET'): User | null {
    const user = getDb().users[userId];
    if (!user) return null;
    user.plan = plan;
    persistDb();
    return user;
  },

  // Feedback & Feature Requests
  createFeedback(record: FeedbackRecord): FeedbackRecord {
    if (!getDb().feedbacks) getDb().feedbacks = {};
    getDb().feedbacks[record.id] = record;
    persistDb();
    return record;
  },

  getAllFeedbacks(): FeedbackRecord[] {
    if (!getDb().feedbacks) return [];
    return Object.values(getDb().feedbacks).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  updateFeedbackStatus(id: string, status: FeedbackRecord['status']): FeedbackRecord | null {
    const db = getDb();
    if (!db.feedbacks || !db.feedbacks[id]) return null;
    db.feedbacks[id]!.status = status;
    persistDb();
    return db.feedbacks[id] ?? null;
  },

  // RGPD - Droit à l'effacement (Article 17) & Portabilité (Article 20)
  deleteUser(id: string): boolean {
    const dbInstance = getDb();
    const user = dbInstance.users[id];
    if (!user) return false;

    delete dbInstance.users[id];
    const normalized = user.email.toLowerCase().trim();
    if (dbInstance.usersByEmail[normalized] === id) {
      delete dbInstance.usersByEmail[normalized];
    }

    for (const keyId of Object.keys(dbInstance.apiKeys)) {
      if (dbInstance.apiKeys[keyId]?.userId === id) {
        const hash = dbInstance.apiKeys[keyId]?.keyHash;
        if (hash) delete dbInstance.apiKeysByHash[hash];
        delete dbInstance.apiKeys[keyId];
      }
    }

    for (const invId of Object.keys(dbInstance.savedInvoices)) {
      if (dbInstance.savedInvoices[invId]?.userId === id) {
        delete dbInstance.savedInvoices[invId];
      }
    }

    if (dbInstance.feedbacks) {
      for (const fbId of Object.keys(dbInstance.feedbacks)) {
        if (dbInstance.feedbacks[fbId]?.userId === id) {
          delete dbInstance.feedbacks[fbId];
        }
      }
    }

    persistDb();
    return true;
  },

  exportUserData(id: string): any {
    const dbInstance = getDb();
    const user = dbInstance.users[id];
    if (!user) return null;

    const invoices = Object.values(dbInstance.savedInvoices).filter((inv) => inv.userId === id);
    const apiKeys = Object.values(dbInstance.apiKeys)
      .filter((k) => k.userId === id)
      .map((k) => ({ id: k.id, name: k.name, keyPrefix: k.keyPrefix, createdAt: k.createdAt }));
    const feedbacks = Object.values(dbInstance.feedbacks || {}).filter((fb) => fb.userId === id);

    return {
      exportedAt: new Date().toISOString(),
      rgpdCompliance: 'Règlement Général sur la Protection des Données (UE 2016/679) - Article 20 Portabilité',
      user: {
        id: user.id,
        email: user.email,
        companyName: user.companyName,
        siren: user.siren,
        plan: user.plan,
        auditsCount: user.auditsCount,
        createdAt: user.createdAt,
      },
      savedInvoices: invoices,
      apiKeys,
      feedbacks,
    };
  },
};
