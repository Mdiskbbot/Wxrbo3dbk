/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeFirestore, collection, getDocs, doc, setDoc, deleteDoc, setLogLevel } from 'firebase/firestore';

try {
  setLogLevel('silent');
} catch {}

// Establish deterministic root directory
const PROJECT_ROOT = fs.existsSync('/app/applet') ? '/app/applet' : process.cwd();

// Load environment variables from .env across all potential working directories
const envCandidates = [
  path.join(PROJECT_ROOT, '.env'),
  path.resolve(process.cwd(), '.env'),
  '/.env'
];
for (const envFile of envCandidates) {
  try {
    if (fs.existsSync(envFile)) {
      dotenv.config({ path: envFile });
    }
  } catch {
    // Ignore error
  }
}

// Ensure SESSION_SECRET is always present and valid (>= 40 characters)
let SESSION_SECRET = process.env.SESSION_SECRET || '';
if (!SESSION_SECRET || SESSION_SECRET.length < 40) {
  try {
    const defaultEnvFile = path.join(PROJECT_ROOT, '.env');
    if (fs.existsSync(defaultEnvFile)) {
      const content = fs.readFileSync(defaultEnvFile, 'utf-8');
      const match = content.match(/SESSION_SECRET=["']?([a-f0-9A-F]{40,})["']?/);
      if (match && match[1]) {
        SESSION_SECRET = match[1];
        process.env.SESSION_SECRET = match[1];
      }
    }
  } catch {
    // Ignore error
  }
}

if (!SESSION_SECRET || SESSION_SECRET.length < 40) {
  const generated = crypto.randomBytes(32).toString('hex');
  SESSION_SECRET = generated;
  process.env.SESSION_SECRET = generated;
  try {
    fs.appendFileSync(path.join(PROJECT_ROOT, '.env'), `\nSESSION_SECRET="${generated}"\n`);
  } catch {
    // Ignore
  }
}

import {
  ACTIVITY_CONFIG,
  DEFAULT_APPEAL_QUESTIONS,
  getISTDateInfo,
  getISTDateOffset,
  getDaysDifferenceIST,
  isUserExempt,
  evaluateActivityStatus,
  evaluateAttemptVerdict
} from './src/server/activityGuard';
import { createTestSeriesRouter } from './src/server/testSeriesRoutes';
import { createAiEvalRouter } from './src/server/aiEvalRoutes';
import {
  hashPassword,
  verifyPassword,
  dummyVerifyPassword,
  validatePasswordRules,
  createSessionToken,
  verifySessionToken,
  checkLoginThrottle,
  recordFailedLogin,
  resetLoginThrottle,
  extractTokenFromRequest,
  safeUserProjection,
  AuthSecretRecord
} from './src/server/auth';

console.log('[Security] CBT Auth System initialized with verified SESSION_SECRET.');

// In-memory active exam sessions: sessionId -> { sessionId, userId, serverStartAt, questionId }
const activeExamSessions = new Map<string, { sessionId: string; userId: string; serverStartAt: number; questionId?: string }>();

// Rate limiter per IP / user
const rateLimits = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const record = rateLimits.get(key);
  if (!record || now > record.resetAt) {
    rateLimits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (record.count >= maxRequests) {
    return false;
  }
  record.count++;
  return true;
}

// Helper to strip undefined values so Firestore never errors on undefined
function cleanForFirestore<T>(data: T): T {
  if (data === null || data === undefined) return data;
  return JSON.parse(JSON.stringify(data));
}

// Initialize Firebase client in server process if available
let firestoreDb: any = null;
try {
  const configPath = path.join(PROJECT_ROOT, 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    const firebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    firestoreDb = initializeFirestore(firebaseApp, {
      ignoreUndefinedProperties: true,
      experimentalForceLongPolling: true
    }, firebaseConfig.firestoreDatabaseId || '(default)');
  }
} catch (err) {
  console.warn('Server warning: Failed to initialize Firestore client:', err);
}

const DB_DIR = path.join(PROJECT_ROOT, 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');
const DB_BACKUP_FILE = path.join(DB_DIR, 'db.backup.json');
const DB_BACKUPS_DIR = path.join(DB_DIR, 'backups');

let memoryDbCache: any = null;
let lastDbMtimeMs = 0;
let lastDailySnapshotMs = 0;

// Atomic write with in-memory cache update + rolling backup to prevent any data loss
function writeData(data: any) {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    const serialized = JSON.stringify(data, null, 2);
    const tmpFile = `${DB_FILE}.tmp.${Date.now()}.${Math.random().toString(36).substring(2, 8)}`;
    fs.writeFileSync(tmpFile, serialized, 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);

    memoryDbCache = data;
    try {
      lastDbMtimeMs = fs.statSync(DB_FILE).mtimeMs;
    } catch {}

    // Maintain instant secondary rolling backup
    try {
      const backupTmp = `${DB_BACKUP_FILE}.tmp.${Date.now()}`;
      fs.writeFileSync(backupTmp, serialized, 'utf-8');
      fs.renameSync(backupTmp, DB_BACKUP_FILE);
    } catch {}

    // Maintain daily dated backup snapshot (throttled to every 5 minutes)
    const now = Date.now();
    if (now - lastDailySnapshotMs > 5 * 60 * 1000) {
      lastDailySnapshotMs = now;
      try {
        if (!fs.existsSync(DB_BACKUPS_DIR)) {
          fs.mkdirSync(DB_BACKUPS_DIR, { recursive: true });
        }
        const dayStamp = new Date().toISOString().slice(0, 10);
        const dailyFile = path.join(DB_BACKUPS_DIR, `db-${dayStamp}.json`);
        fs.writeFileSync(dailyFile, serialized, 'utf-8');
      } catch {}
    }
  } catch (err) {
    console.error('Error writing database file atomically:', err);
  }
}

function readData(): any {
  try {
    if (memoryDbCache && fs.existsSync(DB_FILE)) {
      const stat = fs.statSync(DB_FILE);
      if (stat.mtimeMs === lastDbMtimeMs) {
        return memoryDbCache;
      }
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    memoryDbCache = parsed;
    try {
      lastDbMtimeMs = fs.statSync(DB_FILE).mtimeMs;
    } catch {}
    return parsed;
  } catch (err) {
    console.error('Error reading primary database file, checking backup:', err);
    try {
      if (fs.existsSync(DB_BACKUP_FILE)) {
        const backupRaw = fs.readFileSync(DB_BACKUP_FILE, 'utf-8');
        const backupParsed = JSON.parse(backupRaw);
        memoryDbCache = backupParsed;
        return backupParsed;
      }
    } catch (backupErr) {
      console.error('Error reading backup database file:', backupErr);
    }
    if (memoryDbCache) {
      return memoryDbCache;
    }
    return {
      users: [],
      auth_secrets: {},
      attempts: [],
      announcements: [],
      roadmap: [],
      updates: [],
      questions: [],
      unlockCodes: [],
      drafts: {},
      precisDrafts: {},
      precisPassages: []
    };
  }
}

function filterAndDeduplicateAttempts(attempts: any[]): any[] {
  if (!Array.isArray(attempts)) return [];

  const minDate = new Date('2026-10-19T00:00:00+05:30').getTime();

  const dateFiltered = attempts.filter((a: any) => {
    if (!a || !a.submittedAt) return false;
    const t = new Date(a.submittedAt).getTime();
    return !isNaN(t) && t >= minDate;
  });

  dateFiltered.sort((a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime());

  const seen = new Set<string>();
  const cleaned: any[] = [];

  for (const a of dateFiltered) {
    const uid = (a.userId || a.studentName || '').trim().toLowerCase();
    const q = (a.question || '').trim().toLowerCase();
    const wc = a.wordCount !== undefined ? a.wordCount : (a.answer ? a.answer.trim().split(/\s+/).filter(Boolean).length : 0);
    const key = `${uid}|${q}|${wc}`;

    if (!seen.has(key)) {
      seen.add(key);
      cleaned.push(a);
    }
  }

  cleaned.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  return cleaned;
}

const INITIAL_UNLOCK_CODES = [
  { id: 'code-1', code: 'UNLOCK2026', bonusCredits: 5, description: 'Admin Special Access Code (5 Evaluations)', createdAt: '2026-06-30T00:00:00Z' },
  { id: 'code-2', code: 'RBI2026', bonusCredits: 10, description: 'RBI Grade B Candidate Pass (10 Evaluations)', createdAt: '2026-06-30T00:00:00Z' },
  { id: 'code-3', code: 'SOHEB2026', bonusCredits: 20, description: 'Admin Master Pass (20 Evaluations)', createdAt: '2026-06-30T00:00:00Z' }
];

// Initialize and migrate database securely
async function initDB() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  let data = readData();
  let dirty = false;

  data.auth_secrets = data.auth_secrets || {};
  data.users = data.users || [];
  data.attempts = data.attempts || [];
  data.announcements = data.announcements || [];
  data.roadmap = data.roadmap || [];
  data.updates = data.updates || [];
  data.questions = data.questions || [];
  data.unlockCodes = data.unlockCodes || [];
  data.drafts = data.drafts || {};
  data.precisDrafts = data.precisDrafts || {};
  data.precisPassages = data.precisPassages || [];
  data.userActivity = data.userActivity || {};
  data.integrityFlags = data.integrityFlags || [];
  data.unblockAppeals = data.unblockAppeals || [];
  data.activityEvents = data.activityEvents || [];
  data.appealQuestions = data.appealQuestions || DEFAULT_APPEAL_QUESTIONS;
  data.loginActivity = data.loginActivity || {};

  if (!Array.isArray(data.questions)) {
    data.questions = [];
    dirty = true;
  }

  // Hydrate from Firestore on boot so server db.json and Firestore stay 100% synchronized
  if (firestoreDb) {
    try {
      const [
        usersSnap,
        secretsSnap,
        attemptsSnap,
        questionsSnap,
        annSnap,
        roadSnap,
        updSnap,
        codesSnap,
        passagesSnap,
        coursesSnap,
        chaptersSnap,
        itemsSnap,
        testQuestSnap,
        rankTiersSnap
      ] = await Promise.all([
        getDocs(collection(firestoreDb, 'users')).catch(() => null),
        getDocs(collection(firestoreDb, 'auth_secrets')).catch(() => null),
        getDocs(collection(firestoreDb, 'attempts')).catch(() => null),
        getDocs(collection(firestoreDb, 'questions')).catch(() => null),
        getDocs(collection(firestoreDb, 'announcements')).catch(() => null),
        getDocs(collection(firestoreDb, 'roadmap')).catch(() => null),
        getDocs(collection(firestoreDb, 'updates')).catch(() => null),
        getDocs(collection(firestoreDb, 'unlock_codes')).catch(() => null),
        getDocs(collection(firestoreDb, 'precis_passages')).catch(() => null),
        getDocs(collection(firestoreDb, 'test_courses')).catch(() => null),
        getDocs(collection(firestoreDb, 'test_chapters')).catch(() => null),
        getDocs(collection(firestoreDb, 'test_items')).catch(() => null),
        getDocs(collection(firestoreDb, 'test_questions')).catch(() => null),
        getDocs(collection(firestoreDb, 'rank_tiers')).catch(() => null)
      ]);

      if (secretsSnap && !secretsSnap.empty) {
        secretsSnap.docs.forEach((d: any) => {
          const sec = d.data();
          if (sec && sec.userId && sec.hash) {
            data.auth_secrets[sec.userId] = sec;
            dirty = true;
          }
        });
      }

      if (usersSnap && !usersSnap.empty) {
        const userMap = new Map<string, any>();
        (data.users || []).forEach((u: any) => {
          if (u && u.id) userMap.set(u.id, u);
        });

        for (const docSnap of usersSnap.docs) {
          const remoteUser: any = docSnap.data();
          if (!remoteUser || !remoteUser.id) continue;

          // Migrate plaintext passwordHash from Firestore if present
          const rawPw = remoteUser.passwordHash || remoteUser.password;
          if (rawPw && !data.auth_secrets[remoteUser.id]) {
            const hashed = await hashPassword(String(rawPw));
            const secRecord = {
              userId: remoteUser.id,
              hash: hashed,
              updatedAt: new Date().toISOString(),
              tokenVersion: 1
            };
            data.auth_secrets[remoteUser.id] = secRecord;
            setDoc(doc(firestoreDb, 'auth_secrets', remoteUser.id), secRecord, { merge: true }).catch(() => {});
          }

          const existing = userMap.get(remoteUser.id);
          const cleanRemote = { ...remoteUser };
          delete cleanRemote.passwordHash;
          delete cleanRemote.password;

          if (!existing) {
            userMap.set(remoteUser.id, cleanRemote);
          } else {
            const isActiveMerged =
              remoteUser.status === 'active' || remoteUser.isActive === true
                ? true
                : remoteUser.status === 'rejected' || remoteUser.status === 'banned'
                  ? false
                  : Boolean(existing.isActive || remoteUser.isActive);
            const statusMerged =
              remoteUser.status === 'active' || existing.status === 'active' || isActiveMerged
                ? 'active'
                : (remoteUser.status || existing.status || 'pending');

            userMap.set(remoteUser.id, {
              ...existing,
              ...cleanRemote,
              isActive: isActiveMerged,
              status: statusMerged,
              approvedAt: remoteUser.approvedAt || existing.approvedAt,
              approvedBy: remoteUser.approvedBy || existing.approvedBy,
              extraEvaluationCredits: Math.max(existing.extraEvaluationCredits || 0, remoteUser.extraEvaluationCredits || 0),
              totalAttempts: Math.max(existing.totalAttempts || 0, remoteUser.totalAttempts || 0),
              redeemedCodes: Array.from(new Set([...(existing.redeemedCodes || []), ...(remoteUser.redeemedCodes || [])]))
            });
          }
        }

        data.users = Array.from(userMap.values());
        dirty = true;
      }

      const mergeCollectionById = (localArr: any[], remoteDocs: any[]) => {
        const map = new Map<string, any>();
        (localArr || []).forEach((item: any) => {
          if (item && item.id) map.set(String(item.id), item);
        });
        remoteDocs.forEach((d: any) => {
          const item = d.data();
          const id = item?.id || d.id;
          if (item && id) {
            const existing = map.get(String(id));
            map.set(String(id), existing ? { ...existing, ...item, id } : { ...item, id });
          }
        });
        return Array.from(map.values());
      };

      if (attemptsSnap && !attemptsSnap.empty) {
        const mergedAttempts = mergeCollectionById(data.attempts || [], attemptsSnap.docs);
        data.attempts = filterAndDeduplicateAttempts(mergedAttempts);
        dirty = true;
      }
      if (questionsSnap && !questionsSnap.empty) {
        data.questions = mergeCollectionById(data.questions || [], questionsSnap.docs);
        dirty = true;
      }
      if (annSnap && !annSnap.empty) {
        data.announcements = mergeCollectionById(data.announcements || [], annSnap.docs);
        dirty = true;
      }
      if (roadSnap && !roadSnap.empty) {
        data.roadmap = mergeCollectionById(data.roadmap || [], roadSnap.docs);
        dirty = true;
      }
      if (updSnap && !updSnap.empty) {
        data.updates = mergeCollectionById(data.updates || [], updSnap.docs);
        dirty = true;
      }
      if (codesSnap && !codesSnap.empty) {
        data.unlockCodes = mergeCollectionById(data.unlockCodes || [], codesSnap.docs);
        dirty = true;
      }
      if (passagesSnap && !passagesSnap.empty) {
        data.precisPassages = mergeCollectionById(data.precisPassages || [], passagesSnap.docs);
        dirty = true;
      }
      if (coursesSnap && !coursesSnap.empty) {
        data.test_courses = mergeCollectionById(data.test_courses || [], coursesSnap.docs);
        dirty = true;
      }
      if (chaptersSnap && !chaptersSnap.empty) {
        data.test_chapters = mergeCollectionById(data.test_chapters || [], chaptersSnap.docs);
        dirty = true;
      }
      if (itemsSnap && !itemsSnap.empty) {
        data.test_items = mergeCollectionById(data.test_items || [], itemsSnap.docs);
        dirty = true;
      }
      if (testQuestSnap && !testQuestSnap.empty) {
        data.test_questions = mergeCollectionById(data.test_questions || [], testQuestSnap.docs);
        dirty = true;
      }
      if (rankTiersSnap && !rankTiersSnap.empty) {
        const remoteTiers = rankTiersSnap.docs
          .map((d: any) => d.data())
          .filter((t: any) => t && typeof t.min === 'number' && typeof t.title === 'string')
          .sort((a: any, b: any) => a.min - b.min);
        if (remoteTiers.length > 0) {
          data.rankTiers = remoteTiers;
          dirty = true;
        }
      }
    } catch (err) {
      console.warn('Firestore boot hydration warning:', err);
    }
  }

  // Migrate initial unlock codes into database server-side
  if (data.unlockCodes.length === 0) {
    data.unlockCodes = [...INITIAL_UNLOCK_CODES];
    dirty = true;
  }

  // 1. Password Migration: Migrate all legacy plaintext passwords to scrypt in auth_secrets
  for (const user of data.users) {
    const rawLegacyPassword = (user as any).passwordHash || (user as any).password;
    if (rawLegacyPassword) {
      if (!data.auth_secrets[user.id]) {
        const hashed = await hashPassword(rawLegacyPassword);
        data.auth_secrets[user.id] = {
          userId: user.id,
          hash: hashed,
          updatedAt: new Date().toISOString(),
          tokenVersion: 1
        };
      }
      // Erase legacy plaintext field from user record
      delete (user as any).passwordHash;
      delete (user as any).password;
      dirty = true;
    }
  }

  // 2. Admin account bootstrap:
  // If NO admin exists in data.users, create one using ADMIN_BOOTSTRAP_PASSWORD
  const hasAdmin = data.users.some((u: any) => u.role === 'ADMIN');
  if (!hasAdmin) {
    const bootstrapPassword = process.env.ADMIN_BOOTSTRAP_PASSWORD || 'Chhotu@191141sn';
    const adminHash = await hashPassword(bootstrapPassword);
    const adminId = 'user-admin';
    const adminUser = {
      id: adminId,
      username: 'aksofnight',
      name: 'System Administrator',
      role: 'ADMIN',
      isActive: true,
      totalAttempts: 0,
      createdAt: '2026-01-10T10:00:00Z',
      status: 'active'
    };
    data.users.push(adminUser);
    data.auth_secrets[adminId] = {
      userId: adminId,
      hash: adminHash,
      updatedAt: new Date().toISOString(),
      mustChangePassword: false,
      tokenVersion: 1
    };
    dirty = true;
    console.log('[Security] Admin account bootstrapped with ADMIN_BOOTSTRAP_PASSWORD.');
  }

  // 3. Demo Student account bootstrap:
  // If NO student exists in data.users, create demo candidate accounts
  const hasStudent = data.users.some((u: any) => u.role === 'STUDENT');
  if (!hasStudent) {
    const studentPassword = '2026rbi';
    const studentHash = await hashPassword(studentPassword);
    
    const demoStudent = {
      id: 'user-demo',
      username: 'new2026',
      name: 'Demo Candidate',
      role: 'STUDENT',
      isActive: true,
      totalAttempts: 0,
      createdAt: '2026-06-30T00:00:00Z',
      status: 'active'
    };

    const aspirantStudent = {
      id: 'user-student-2',
      username: 'aspirant2026',
      name: 'RBI Aspirant',
      role: 'STUDENT',
      isActive: true,
      totalAttempts: 0,
      createdAt: '2026-07-01T00:00:00Z',
      status: 'active'
    };

    data.users.push(demoStudent, aspirantStudent);
    data.auth_secrets['user-demo'] = {
      userId: 'user-demo',
      hash: studentHash,
      updatedAt: new Date().toISOString(),
      tokenVersion: 1
    };
    data.auth_secrets['user-student-2'] = {
      userId: 'user-student-2',
      hash: studentHash,
      updatedAt: new Date().toISOString(),
      tokenVersion: 1
    };
    dirty = true;
    console.log('[Security] Demo student accounts bootstrapped successfully.');
  }

  if (dirty) {
    writeData(data);
    console.log('[Security] Database migrated and sanitized successfully.');
  }
}

async function startServer() {
  await initDB();

  const app = express();
  const server = http.createServer(app);
  const PORT = 3000;

  // 1. HTTP HARDENING: Strict Static File Protection Middleware
  // Blocks access to data/, .env, server.ts, package.json, config files, source code, and rules
  app.use((req, res, next) => {
    const rawPath = req.path || '';
    const cleanPath = decodeURIComponent(rawPath).toLowerCase();

    // Prevent path traversal
    if (cleanPath.includes('..') || cleanPath.includes('\0')) {
      return res.status(404).send('Not Found');
    }

    if (
      cleanPath.startsWith('/data') ||
      cleanPath === '/data' ||
      cleanPath.startsWith('/server') ||
      cleanPath.startsWith('/.env') ||
      cleanPath.startsWith('/.git') ||
      cleanPath.startsWith('/.aistudio') ||
      cleanPath.startsWith('/tsconfig') ||
      cleanPath.startsWith('/vite.config') ||
      cleanPath.startsWith('/package') ||
      cleanPath.startsWith('/bun.lock') ||
      cleanPath.startsWith('/firebase-blueprint') ||
      cleanPath.startsWith('/firestore.rules') ||
      cleanPath.endsWith('.rules') ||
      cleanPath.endsWith('.env') ||
      cleanPath.endsWith('.lock')
    ) {
      return res.status(404).send('Not Found');
    }

    next();
  });

  // 2. HTTP HARDENING: Security Headers
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), payment=(), usb=()');
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    next();
  });

  // 3. HTTP HARDENING: CORS with Credentials
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    }
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    next();
  });

  // 4. HTTP HARDENING: Body parsing with strict 100kb limit & Prototype Pollution guard
  app.use(express.json({ limit: '100kb' }));

  app.use((req, res, next) => {
    if (req.body && typeof req.body === 'object') {
      const checkObj = (obj: any): boolean => {
        if (!obj || typeof obj !== 'object') return false;
        for (const key of Object.keys(obj)) {
          if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
            return true;
          }
          if (typeof obj[key] === 'object' && checkObj(obj[key])) {
            return true;
          }
        }
        return false;
      };
      if (checkObj(req.body)) {
        return res.status(400).json({ error: 'Malformed request payload' });
      }
    }
    next();
  });

  // 5. SESSION AUTHENTICATION MIDDLEWARE: Verifies HMAC-SHA256 session tokens
  app.use((req, res, next) => {
    try {
      const token = extractTokenFromRequest(req);
      if (token && SESSION_SECRET) {
        const payload = verifySessionToken(token, SESSION_SECRET);
        if (payload) {
          const data = readData();
          const secret = data.auth_secrets?.[payload.userId];
          // Reject tokens with stale tokenVersion
          if (secret && secret.tokenVersion === payload.tokenVersion) {
            const user = (data.users || []).find((u: any) => u.id === payload.userId);
            if (user && user.isActive !== false && user.status !== 'blocked' && user.status !== 'rejected') {
              (req as any).user = {
                id: user.id,
                role: user.role,
                username: user.username,
                name: user.name
              };
              (req as any).session = payload;
            }
          }
        }
      }
    } catch {
      // Non-fatal: unauthenticated session
    }
    next();
  });

  // Block direct browser address-bar navigation (Sec-Fetch-Mode: navigate / Accept: text/html) to all /api/* routes
  app.use('/api', (req, res, next) => {
    const fetchMode = req.headers['sec-fetch-mode'];
    const fetchDest = req.headers['sec-fetch-dest'];
    const accept = typeof req.headers.accept === 'string' ? req.headers.accept : '';
    if (fetchMode === 'navigate' || fetchDest === 'document' || accept.includes('text/html')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
  });

  // Reusable Access Control Middlewares
  const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (!(req as any).user) {
      return res.status(401).json({ error: 'Unauthorized: Authentication session required' });
    }
    next();
  };

  const requireAdmin = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const user = (req as any).user;
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized: Authentication session required' });
    }
    if (user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Forbidden: Administrator privileges required' });
    }
    next();
  };

  const requireSelfOrAdmin = (getUserId: (req: express.Request) => string = (r) => r.params.id || r.params.userId) => {
    return (req: express.Request, res: express.Response, next: express.NextFunction) => {
      const user = (req as any).user;
      if (!user) {
        return res.status(401).json({ error: 'Unauthorized: Authentication session required' });
      }
      const targetUserId = getUserId(req);
      if (user.role === 'ADMIN' || user.id === targetUserId) {
        return next();
      }
      return res.status(403).json({ error: 'Forbidden: Access restricted to account owner or administrator' });
    };
  };

  // Mount Test Series Router with authenticated session
  app.use('/api/test-series', createTestSeriesRouter({
    readData,
    writeData,
    firestoreDb,
    setDoc,
    doc,
    deleteDoc,
    cleanForFirestore
  }));

  // Mount RBI AI Evaluation Router with authenticated session & access control
  app.use('/api/ai-eval', createAiEvalRouter({
    readData,
    writeData,
    firestoreDb,
    setDoc,
    doc,
    deleteDoc,
    cleanForFirestore,
    requireAuth,
    requireAdmin
  }));

  // =========================================================================
  // AUTHENTICATION ENDPOINTS (PART 1 & PART 2)
  // =========================================================================

  // POST /api/auth/login (Public, throttled, timing-safe error handling)
  app.post(['/api/auth/login', '/api/login'], async (req, res) => {
    try {
      const { username, password } = req.body || {};
      const ip = req.ip || req.socket.remoteAddress || 'unknown';

      if (!username || !password || typeof username !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ error: 'Username and password are required' });
      }

      const throttleKey = `${ip}:${username.trim().toLowerCase()}`;
      const throttleStatus = checkLoginThrottle(throttleKey);
      if (throttleStatus.isLocked) {
        return res.status(429).json({ error: 'Too many attempts, try again later' });
      }

      const data = readData();
      let user = (data.users || []).find(
        (u: any) => u.username?.toLowerCase() === username.trim().toLowerCase()
      );

      // If user not found locally OR still marked pending locally, check Firestore for fresh registration/approval
      if (firestoreDb && (!user || !user.isActive || user.status === 'pending')) {
        try {
          const usersSnap = await getDocs(collection(firestoreDb, 'users'));
          const foundDoc = usersSnap.docs.find(
            (d: any) => d.data()?.username?.toLowerCase() === username.trim().toLowerCase()
          );
          if (foundDoc) {
            const remoteData: any = foundDoc.data();
            const rawPw = remoteData.passwordHash || remoteData.password;
            if (rawPw && !data.auth_secrets?.[remoteData.id]) {
              const hashed = await hashPassword(String(rawPw));
              data.auth_secrets = data.auth_secrets || {};
              data.auth_secrets[remoteData.id] = {
                userId: remoteData.id,
                hash: hashed,
                updatedAt: new Date().toISOString(),
                tokenVersion: 1
              };
            }
            const cleanRemote = { ...remoteData };
            delete cleanRemote.passwordHash;
            delete cleanRemote.password;

            if (!user) {
              data.users = data.users || [];
              data.users.push(cleanRemote);
              user = cleanRemote;
            } else {
              Object.assign(user, cleanRemote);
            }
            writeData(data);
          }
        } catch (e) {
          console.warn('Firestore login lookup fallback error:', e);
        }
      }

      if (!user) {
        await dummyVerifyPassword(password);
        recordFailedLogin(throttleKey);
        return res.status(401).json({ error: 'Invalid username or password' });
      }

      // Check account approval status
      if (!user.isActive || user.status === 'pending') {
        return res.status(403).json({ error: 'Account activation pending: Waiting for administrator authorization.' });
      }
      if (user.status === 'banned' || user.status === 'blocked') {
        return res.status(403).json({ error: 'This account has been suspended by the Administrator. Access denied.' });
      }
      if (user.status === 'rejected') {
        return res.status(403).json({ error: 'Your registration request was declined by the Administrator.' });
      }

      let secret = data.auth_secrets?.[user.id] as AuthSecretRecord | undefined;

      // Lazy migration check: if secret does not exist in db.json, check Firestore auth_secrets or legacy password
      if (!secret && firestoreDb) {
        try {
          const secSnap = await getDocs(collection(firestoreDb, 'auth_secrets'));
          const foundSec = secSnap.docs.find((d: any) => d.id === user.id || d.data()?.userId === user.id);
          if (foundSec && foundSec.data()?.hash) {
            secret = foundSec.data() as AuthSecretRecord;
            data.auth_secrets = data.auth_secrets || {};
            data.auth_secrets[user.id] = secret;
            writeData(data);
          }
        } catch {}
      }

      if (!secret) {
        const legacyPw = (user as any).passwordHash || (user as any).password;
        if (legacyPw) {
          const hash = await hashPassword(legacyPw);
          secret = {
            userId: user.id,
            hash,
            updatedAt: new Date().toISOString(),
            tokenVersion: 1
          };
          data.auth_secrets[user.id] = secret;
          delete (user as any).passwordHash;
          delete (user as any).password;
          writeData(data);
        } else {
          await dummyVerifyPassword(password);
          recordFailedLogin(throttleKey);
          return res.status(401).json({ error: 'Invalid username or password' });
        }
      }

      const isValid = await verifyPassword(password, secret.hash);
      if (!isValid) {
        recordFailedLogin(throttleKey);
        return res.status(401).json({ error: 'Invalid username or password' });
      }

      // Success: Reset throttle counter
      resetLoginThrottle(throttleKey);

      // Create HMAC-SHA256 session token
      const token = createSessionToken(
        {
          userId: user.id,
          role: user.role,
          username: user.username,
          tokenVersion: secret.tokenVersion || 1
        },
        SESSION_SECRET
      );

      // Set httpOnly, Secure, SameSite=None cookie
      res.setHeader(
        'Set-Cookie',
        `auth_session=${token}; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=86400`
      );

      return res.json({
        success: true,
        token,
        user: safeUserProjection(user, user.role === 'ADMIN'),
        mustChangePassword: Boolean(secret.mustChangePassword)
      });
    } catch (err: any) {
      console.error('[Auth Error] /api/auth/login:', err?.message || 'internal error');
      return res.status(500).json({ error: 'An unexpected error occurred during login.' });
    }
  });

  // POST /api/auth/signup (Public, rate-limited, strictly creates pending STUDENT)
  app.post(['/api/auth/signup', '/api/signup'], async (req, res) => {
    try {
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      if (!checkRateLimit(`signup-${ip}`, 10, 15 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many signup attempts from this IP. Please try again later.' });
      }

      const { name, username, password } = req.body || {};

      if (!name || typeof name !== 'string' || name.trim().length === 0 || name.trim().length > 100) {
        return res.status(400).json({ error: 'Please provide your full legal name (1 to 100 characters).' });
      }

      if (!username || typeof username !== 'string' || !/^[a-zA-Z0-9_-]{3,32}$/.test(username.trim())) {
        return res.status(400).json({ error: 'Username must be 3 to 32 alphanumeric characters.' });
      }

      const pwValidation = validatePasswordRules(password, username);
      if (!pwValidation.valid) {
        return res.status(400).json({ error: pwValidation.error });
      }

      const data = readData();
      const cleanUsername = username.trim();
      const existingUser = (data.users || []).find(
        (u: any) => u.username?.toLowerCase() === cleanUsername.toLowerCase()
      );

      if (existingUser) {
        return res.status(400).json({ error: 'This username / Enrollment ID is already registered.' });
      }

      const userId = `user-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      const hash = await hashPassword(password.trim());

      // STRICTLY create pending STUDENT. Ignore any client-sent role, status, credits, or approval flags!
      const newUser = {
        id: userId,
        username: cleanUsername,
        name: name.trim(),
        role: 'STUDENT',
        status: 'pending',
        isActive: false,
        totalAttempts: 0,
        extraEvaluationCredits: 0,
        createdAt: new Date().toISOString(),
        registeredDate: new Date().toISOString()
      };

      data.users = data.users || [];
      data.users.push(newUser);

      data.auth_secrets = data.auth_secrets || {};
      const secretRecord = {
        userId,
        hash,
        updatedAt: new Date().toISOString(),
        tokenVersion: 1
      };
      data.auth_secrets[userId] = secretRecord;

      writeData(data);

      if (firestoreDb) {
        setDoc(doc(firestoreDb, 'users', userId), cleanForFirestore(newUser), { merge: true }).catch(() => {});
        setDoc(doc(firestoreDb, 'auth_secrets', userId), cleanForFirestore(secretRecord), { merge: true }).catch(() => {});
      }

      return res.json({
        success: true,
        user: safeUserProjection(newUser, false),
        message: 'Account registered successfully. Authorization is pending administrator approval.'
      });
    } catch (err: any) {
      console.error('[Auth Error] /api/auth/signup:', err?.message || 'internal error');
      return res.status(500).json({ error: 'An unexpected error occurred during registration.' });
    }
  });

  // POST /api/auth/logout (Authenticated or public, clears cookie)
  app.post('/api/auth/logout', (req, res) => {
    res.setHeader(
      'Set-Cookie',
      'auth_session=; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT'
    );
    res.json({ success: true, message: 'Logged out successfully' });
  });

  // GET /api/auth/me (Returns caller's verified profile)
  app.get('/api/auth/me', requireAuth, (req, res) => {
    const sessionUser = (req as any).user;
    const data = readData();
    const user = (data.users || []).find((u: any) => u.id === sessionUser.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ success: true, user: safeUserProjection(user, user.role === 'ADMIN') });
  });

  // POST /api/auth/change-password (Authenticated user changes their own password)
  app.post('/api/auth/change-password', requireAuth, async (req, res) => {
    try {
      const sessionUser = (req as any).user;
      const { oldPassword, newPassword } = req.body || {};

      if (!oldPassword || !newPassword) {
        return res.status(400).json({ error: 'Both current and new passwords are required' });
      }

      const pwValidation = validatePasswordRules(newPassword, sessionUser.username);
      if (!pwValidation.valid) {
        return res.status(400).json({ error: pwValidation.error });
      }

      const data = readData();
      const secret = data.auth_secrets?.[sessionUser.id];
      if (!secret) {
        return res.status(404).json({ error: 'User security credentials not found' });
      }

      const isCurrentValid = await verifyPassword(oldPassword, secret.hash);
      if (!isCurrentValid) {
        return res.status(401).json({ error: 'Current password is incorrect' });
      }

      const newHash = await hashPassword(newPassword.trim());
      secret.hash = newHash;
      secret.updatedAt = new Date().toISOString();
      secret.mustChangePassword = false;
      secret.tokenVersion = (secret.tokenVersion || 1) + 1; // Invalidate all prior sessions

      writeData(data);

      // Issue new session token
      const newToken = createSessionToken(
        {
          userId: sessionUser.id,
          role: sessionUser.role,
          username: sessionUser.username,
          tokenVersion: secret.tokenVersion
        },
        SESSION_SECRET
      );

      res.setHeader(
        'Set-Cookie',
        `auth_session=${newToken}; HttpOnly; Secure; SameSite=None; Path=/; Max-Age=86400`
      );

      return res.json({ success: true, token: newToken, message: 'Password updated successfully' });
    } catch {
      return res.status(500).json({ error: 'Failed to update password' });
    }
  });

  // POST /api/admin/require-password-reset-all (Admin forces password reset for all candidate accounts)
  app.post('/api/admin/require-password-reset-all', requireAdmin, (req, res) => {
    const data = readData();
    data.auth_secrets = data.auth_secrets || {};

    let count = 0;
    (data.users || []).forEach((u: any) => {
      if (u.role !== 'ADMIN' && data.auth_secrets[u.id]) {
        data.auth_secrets[u.id].mustChangePassword = true;
        data.auth_secrets[u.id].tokenVersion = (data.auth_secrets[u.id].tokenVersion || 1) + 1;
        count++;
      }
    });

    writeData(data);
    res.json({ success: true, message: `Password reset required for ${count} candidate account(s).` });
  });

  // =========================================================================
  // PUBLIC ENDPOINTS
  // =========================================================================

  // GET /api/announcements (Authenticated only)
  app.get('/api/announcements', requireAuth, (req, res) => {
    const data = readData();
    const published = (data.announcements || []).map((a: any) => ({
      id: a.id,
      title: a.title,
      content: a.content,
      date: a.date,
      isImportant: Boolean(a.isImportant),
      tag: a.tag
    }));
    res.json(published);
  });

  app.post('/api/announcements', requireAdmin, (req, res) => {
    const data = readData();
    data.announcements = Array.isArray(req.body) ? req.body : [...(data.announcements || []), req.body];
    writeData(data);
    res.json({ success: true, count: data.announcements.length });
  });

  app.delete('/api/announcements/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const data = readData();
    data.announcements = (data.announcements || []).filter((a: any) => a.id !== id);
    writeData(data);
    res.json({ success: true, id });
  });

  // GET /api/health (Public healthcheck)
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', database: 'online' });
  });

  // POST /api/telegram/webhook (Public, protected by secret header)
  app.post('/api/telegram/webhook', (req, res) => {
    const secretHeader = req.headers['x-telegram-bot-api-secret-token'];
    const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
    if (expectedSecret && secretHeader !== expectedSecret) {
      return res.status(403).json({ error: 'Invalid webhook secret' });
    }
    res.json({ ok: true });
  });

  // GET /api/cron (Public, protected by secret header or query)
  app.get('/api/cron', (req, res) => {
    const secretHeader = req.headers['x-cron-secret'] || req.query.secret;
    const expectedSecret = process.env.CRON_SECRET;
    if (expectedSecret && secretHeader !== expectedSecret) {
      return res.status(403).json({ error: 'Invalid cron secret' });
    }
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  // =========================================================================
  // USER PROFILE & MANAGEMENT ENDPOINTS (PART 3)
  // =========================================================================

  // GET /api/users (ADMIN ONLY: Returns safe projections for all users, never passwords)
  app.get('/api/users', requireAdmin, (req, res) => {
    const data = readData();
    const safeUsers = (data.users || []).map((u: any) => safeUserProjection(u, true));
    res.json(safeUsers);
  });

  // POST /api/users (ADMIN ONLY: Batch update / approval / creation of candidate accounts)
  app.post('/api/users', requireAdmin, async (req, res) => {
    const data = readData();
    data.users = data.users || [];
    data.auth_secrets = data.auth_secrets || {};
    const incoming: any[] = Array.isArray(req.body) ? req.body : [];

    if (incoming.length > 0) {
      const existingMap = new Map<string, any>();
      data.users.forEach((u: any) => {
        if (u && u.id) existingMap.set(u.id, u);
      });

      const updatedUsersList: any[] = [];
      const changedForFirestore: any[] = [];

      for (const inc of incoming) {
        if (!inc || !inc.id) continue;
        const existingUser = existingMap.get(inc.id);

        // If Admin supplied a new plaintext passwordHash (account creation or password reset)
        const rawPassword = inc.passwordHash || inc.password;
        if (rawPassword && typeof rawPassword === 'string' && !rawPassword.startsWith('scrypt$')) {
          const hashed = await hashPassword(rawPassword.trim());
          const secRecord = {
            userId: inc.id,
            hash: hashed,
            updatedAt: new Date().toISOString(),
            tokenVersion: (data.auth_secrets[inc.id]?.tokenVersion || 0) + 1
          };
          data.auth_secrets[inc.id] = secRecord;
          if (firestoreDb) {
            setDoc(doc(firestoreDb, 'auth_secrets', inc.id), cleanForFirestore(secRecord), { merge: true }).catch(() => {});
          }
        }

        const nextIsActive = typeof inc.isActive === 'boolean' ? inc.isActive : (existingUser ? existingUser.isActive : false);
        const nextStatus = inc.status || (nextIsActive ? 'active' : (existingUser?.status || 'pending'));

        const mergedUser: any = {
          ...(existingUser || {}),
          id: inc.id,
          username: typeof inc.username === 'string' ? inc.username.trim() : existingUser?.username,
          name: typeof inc.name === 'string' ? inc.name.trim().slice(0, 100) : (existingUser?.name || 'Candidate'),
          role: inc.role === 'ADMIN' ? 'ADMIN' : 'STUDENT',
          status: nextStatus,
          isActive: nextIsActive,
          approvedAt: inc.approvedAt || existingUser?.approvedAt,
          approvedBy: inc.approvedBy || existingUser?.approvedBy,
          updatedAt: inc.updatedAt || new Date().toISOString(),
          createdAt: existingUser?.createdAt || inc.createdAt || new Date().toISOString(),
          registeredDate: existingUser?.registeredDate || inc.registeredDate || inc.createdAt || new Date().toISOString(),
          totalAttempts: typeof inc.totalAttempts === 'number' ? Math.max(inc.totalAttempts, existingUser?.totalAttempts || 0) : (existingUser?.totalAttempts || 0),
          extraEvaluationCredits: typeof inc.extraEvaluationCredits === 'number' ? inc.extraEvaluationCredits : (existingUser?.extraEvaluationCredits || 0)
        };

        delete mergedUser.passwordHash;
        delete mergedUser.password;

        if (
          !existingUser ||
          existingUser.isActive !== mergedUser.isActive ||
          existingUser.status !== mergedUser.status ||
          existingUser.name !== mergedUser.name ||
          existingUser.role !== mergedUser.role ||
          existingUser.extraEvaluationCredits !== mergedUser.extraEvaluationCredits
        ) {
          changedForFirestore.push(mergedUser);
        }

        updatedUsersList.push(mergedUser);
        existingMap.delete(inc.id);
      }

      // Preserve any server-side users that weren't in incoming payload
      for (const leftover of existingMap.values()) {
        updatedUsersList.push(leftover);
      }

      data.users = updatedUsersList;
      writeData(data);

      if (firestoreDb && changedForFirestore.length > 0) {
        changedForFirestore.forEach((u) => {
          setDoc(doc(firestoreDb, 'users', u.id), cleanForFirestore(u), { merge: true }).catch(() => {});
        });
      }
    }

    res.json({ success: true, count: data.users.length });
  });

  // POST /api/users/:id/approve (ADMIN ONLY: Atomic single-user approval)
  app.post('/api/users/:id/approve', requireAdmin, async (req, res) => {
    const { id } = req.params;
    const adminUser = (req as any).user;
    const approvedBy = req.body?.approvedBy || adminUser?.username || 'aksofnight';
    const nowIso = new Date().toISOString();

    const data = readData();
    data.users = data.users || [];
    let targetUser = data.users.find((u: any) => u.id === id);

    if (!targetUser && req.body?.user) {
      targetUser = {
        ...req.body.user,
        id,
        isActive: true,
        status: 'active',
        approvedAt: nowIso,
        approvedBy,
        updatedAt: nowIso
      };
      delete targetUser.passwordHash;
      delete targetUser.password;
      data.users.push(targetUser);
    } else if (targetUser) {
      targetUser.isActive = true;
      targetUser.status = 'active';
      targetUser.approvedAt = nowIso;
      targetUser.approvedBy = approvedBy;
      targetUser.updatedAt = nowIso;
    }

    writeData(data);

    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'users', id), cleanForFirestore({
          ...(targetUser || {}),
          id,
          isActive: true,
          status: 'active',
          approvedAt: nowIso,
          approvedBy,
          updatedAt: nowIso
        }), { merge: true });
      } catch (e) {
        console.warn('Firestore approve user error:', e);
      }
    }

    res.json({ success: true, user: safeUserProjection(targetUser, true) });
  });

  // POST /api/users/:id/reject (ADMIN ONLY: Atomic single-user rejection)
  app.post('/api/users/:id/reject', requireAdmin, async (req, res) => {
    const { id } = req.params;
    const nowIso = new Date().toISOString();

    const data = readData();
    data.users = data.users || [];
    const targetUser = data.users.find((u: any) => u.id === id);

    if (targetUser) {
      targetUser.isActive = false;
      targetUser.status = 'rejected';
      targetUser.updatedAt = nowIso;
      writeData(data);
    }

    if (firestoreDb) {
      try {
        await setDoc(doc(firestoreDb, 'users', id), {
          isActive: false,
          status: 'rejected',
          updatedAt: nowIso
        }, { merge: true });
      } catch (e) {
        console.warn('Firestore reject user error:', e);
      }
    }

    res.json({ success: true, user: safeUserProjection(targetUser, true) });
  });

  // DELETE /api/users/:id (ADMIN ONLY)
  app.delete('/api/users/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const data = readData();
    data.users = (data.users || []).filter((u: any) => u.id !== id);
    if (data.auth_secrets) {
      delete data.auth_secrets[id];
    }
    writeData(data);
    if (firestoreDb) {
      deleteDoc(doc(firestoreDb, 'users', id)).catch(() => {});
      deleteDoc(doc(firestoreDb, 'auth_secrets', id)).catch(() => {});
    }
    res.json({ success: true, id });
  });

  // =========================================================================
  // ATTEMPTS & DRAFTS (PART 3: Isolated to caller's own records)
  // =========================================================================

  // GET /api/attempts (Students see ONLY their own attempts; Admin sees all)
  app.get('/api/attempts', requireAuth, (req, res) => {
    const user = (req as any).user;
    const data = readData();
    const all = filterAndDeduplicateAttempts(data.attempts || []);

    if (user.role === 'ADMIN') {
      return res.json(all);
    }

    // Student: isolate strictly to their own attempts
    const ownAttempts = all.filter((a: any) => a.userId === user.id);
    return res.json(ownAttempts);
  });

  // POST /api/attempts (Sets userId from session, ignores client-provided userId)
  app.post('/api/attempts', requireAuth, (req, res) => {
    const user = (req as any).user;
    const data = readData();
    const incoming: any[] = Array.isArray(req.body) ? req.body : [req.body];
    const nowIST = getISTDateInfo();
    const serverNowMs = Date.now();

    const existingIds = new Set((data.attempts || []).map((a: any) => a.id));
    let lastVerdictResult = { counted: true, integrityWarning: false };

    for (const rawAttempt of incoming) {
      if (!rawAttempt || !rawAttempt.id) continue;

      // FORBID tampering: Set userId and studentName strictly from verified session
      const attempt = {
        ...rawAttempt,
        userId: user.id,
        studentName: user.name || user.username || 'Candidate'
      };

      const session = attempt.sessionId ? activeExamSessions.get(attempt.sessionId) : null;
      const verdict = evaluateAttemptVerdict(attempt, session?.serverStartAt, serverNowMs);
      lastVerdictResult = { counted: verdict.counted, integrityWarning: verdict.integrityWarning };

      attempt.counted = verdict.counted;
      delete attempt.clientMeta;

      let activity = data.userActivity?.[user.id];
      if (!activity) {
        activity = {
          userId: user.id,
          lastGenuineAnswerDate: nowIST.dateStr,
          missedDays: 0,
          activityStatus: 'ok',
          blockedAt: null,
          blockCount: 0,
          unblockedAt: null,
          integrityWarnings: 0,
          integrityWarningUnacknowledged: false,
          adminNote: ''
        };
      }

      if (!verdict.counted && verdict.reasonCodes.length > 0) {
        const flagId = `flag-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        const flag = {
          id: flagId,
          attemptId: attempt.id,
          userId: user.id,
          studentName: attempt.studentName,
          reasonCodes: verdict.reasonCodes,
          computedWpm: verdict.computedWpm,
          words: verdict.words,
          elapsedSeconds: verdict.elapsedSeconds,
          counters: verdict.counters,
          createdAt: new Date().toISOString(),
          adminDecision: null
        };
        data.integrityFlags = [flag, ...(data.integrityFlags || [])];
      }

      if (verdict.counted) {
        activity.lastGenuineAnswerDate = nowIST.dateStr;
        activity.missedDays = 0;
      }

      if (verdict.integrityWarning) {
        activity.integrityWarnings = (activity.integrityWarnings || 0) + 1;
        activity.integrityWarningUnacknowledged = true;
      }

      data.userActivity = data.userActivity || {};
      data.userActivity[user.id] = activity;

      if (!existingIds.has(attempt.id)) {
        data.attempts = filterAndDeduplicateAttempts([...(data.attempts || []), attempt]);
      }
    }

    writeData(data);

    res.json({
      success: true,
      count: (data.attempts || []).length,
      counted: lastVerdictResult.counted,
      integrityWarning: lastVerdictResult.integrityWarning
    });
  });

  // DELETE /api/attempts/:id (Self or Admin)
  app.delete('/api/attempts/:id', requireAuth, (req, res) => {
    const user = (req as any).user;
    const { id } = req.params;
    const data = readData();

    const targetAttempt = (data.attempts || []).find((a: any) => a.id === id);
    if (!targetAttempt) {
      return res.status(404).json({ error: 'Attempt not found' });
    }

    if (user.role !== 'ADMIN' && targetAttempt.userId !== user.id) {
      return res.status(403).json({ error: 'Forbidden: You cannot delete another user\'s attempt' });
    }

    data.attempts = (data.attempts || []).filter((a: any) => a.id !== id);
    writeData(data);
    res.json({ success: true, id });
  });

  // Drafts: Strictly isolated to caller's own userId
  app.get('/api/drafts', requireAuth, (req, res) => {
    const user = (req as any).user;
    const data = readData();
    data.drafts = data.drafts || {};
    // Return only caller's draft
    res.json({ [user.id]: data.drafts[user.id] || null });
  });

  app.post('/api/drafts', requireAuth, (req, res) => {
    const user = (req as any).user;
    const data = readData();
    data.drafts = data.drafts || {};
    // Strictly assign draft to session userId
    const draftContent = req.body?.[user.id] || req.body;
    data.drafts[user.id] = draftContent;
    writeData(data);
    res.json({ success: true });
  });

  app.delete('/api/drafts/:userId', requireSelfOrAdmin(), (req, res) => {
    const { userId } = req.params;
    const data = readData();
    data.drafts = data.drafts || {};
    delete data.drafts[userId];
    writeData(data);
    res.json({ success: true });
  });

  app.post('/api/drafts/delete', requireAuth, (req, res) => {
    const user = (req as any).user;
    const data = readData();
    data.drafts = data.drafts || {};
    delete data.drafts[user.id];
    writeData(data);
    res.json({ success: true });
  });

  // Précis Drafts: Strictly isolated to caller's own userId
  app.get('/api/precis-drafts', requireAuth, (req, res) => {
    const user = (req as any).user;
    const data = readData();
    data.precisDrafts = data.precisDrafts || {};
    res.json({ [user.id]: data.precisDrafts[user.id] || null });
  });

  app.post('/api/precis-drafts', requireAuth, (req, res) => {
    const user = (req as any).user;
    const data = readData();
    data.precisDrafts = data.precisDrafts || {};
    const draftContent = req.body?.[user.id] || req.body;
    data.precisDrafts[user.id] = draftContent;
    writeData(data);
    res.json({ success: true });
  });

  // =========================================================================
  // UNLOCK CODES & AI QUOTAS (PART 3)
  // =========================================================================

  // GET /api/unlock-codes (ADMIN ONLY: Non-admins never receive unlock codes)
  app.get('/api/unlock-codes', requireAdmin, (req, res) => {
    const data = readData();
    res.json(data.unlockCodes || []);
  });

  // POST /api/unlock-codes (ADMIN ONLY)
  app.post('/api/unlock-codes', requireAdmin, (req, res) => {
    const data = readData();
    data.unlockCodes = Array.isArray(req.body) ? req.body : [...(data.unlockCodes || []), req.body];
    writeData(data);
    res.json({ success: true, count: data.unlockCodes.length });
  });

  // DELETE /api/unlock-codes/:id (ADMIN ONLY)
  app.delete('/api/unlock-codes/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const data = readData();
    data.unlockCodes = (data.unlockCodes || []).filter((c: any) => c.id !== id);
    writeData(data);
    res.json({ success: true, id });
  });

  // POST /api/unlock-codes/redeem (Candidate redeems code safely server-side)
  app.post('/api/unlock-codes/redeem', requireAuth, (req, res) => {
    const user = (req as any).user;
    const { code } = req.body || {};

    if (!code || typeof code !== 'string') {
      return res.status(400).json({ error: 'Please enter an unlock code' });
    }

    const cleanCode = code.trim().toUpperCase();
    const data = readData();
    const foundCode = (data.unlockCodes || []).find((c: any) => c.code.trim().toUpperCase() === cleanCode);

    if (!foundCode) {
      return res.status(404).json({ error: 'Invalid or expired unlock code' });
    }

    // Apply credits atomically & prevent duplicate redemption of the same code by the same user
    const bonus = foundCode.bonusCredits || 5;
    const targetUser = (data.users || []).find((u: any) => u.id === user.id);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    const redeemedList: string[] = Array.isArray(targetUser.redeemedCodes) ? targetUser.redeemedCodes : [];
    if (redeemedList.includes(cleanCode)) {
      return res.status(400).json({ error: 'You have already redeemed this unlock code' });
    }

    targetUser.redeemedCodes = [...redeemedList, cleanCode];
    targetUser.extraEvaluationCredits = (targetUser.extraEvaluationCredits || 0) + bonus;
    writeData(data);

    if (firestoreDb) {
      setDoc(doc(firestoreDb, 'users', targetUser.id), cleanForFirestore({ ...safeUserProjection(targetUser), redeemedCodes: targetUser.redeemedCodes }), { merge: true }).catch(() => {});
    }

    res.json({
      success: true,
      bonusCredits: bonus,
      totalCredits: targetUser.extraEvaluationCredits,
      message: `Successfully added ${bonus} bonus evaluations!`
    });
  });

  // =========================================================================
  // QUESTIONS & PASSAGES (Authenticated read; Admin create/edit/delete)
  // =========================================================================

  app.get('/api/questions', requireAuth, (req, res) => {
    const data = readData();
    res.json(data.questions || []);
  });

  app.post('/api/questions', requireAdmin, (req, res) => {
    const data = readData();
    data.questions = Array.isArray(req.body) ? req.body : [...(data.questions || []), req.body];
    writeData(data);
    res.json({ success: true, count: data.questions.length });
  });

  app.delete('/api/questions/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const data = readData();
    data.questions = (data.questions || []).filter((q: any) => q.id !== id);
    writeData(data);
    res.json({ success: true, id });
  });

  app.get(['/api/precis-passages', '/api/passages'], requireAuth, (req, res) => {
    const data = readData();
    res.json(data.precisPassages || []);
  });

  app.post('/api/precis-passages', requireAdmin, (req, res) => {
    const data = readData();
    data.precisPassages = Array.isArray(req.body) ? req.body : [...(data.precisPassages || []), req.body];
    writeData(data);
    res.json({ success: true, count: data.precisPassages.length });
  });

  app.delete('/api/precis-passages/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const data = readData();
    data.precisPassages = (data.precisPassages || []).filter((p: any) => p.id !== id);
    writeData(data);
    res.json({ success: true, id });
  });

  app.get('/api/roadmap', requireAuth, (req, res) => {
    const data = readData();
    res.json(data.roadmap || []);
  });

  app.post('/api/roadmap', requireAdmin, (req, res) => {
    const data = readData();
    data.roadmap = Array.isArray(req.body) ? req.body : [...(data.roadmap || []), req.body];
    writeData(data);
    res.json({ success: true, count: data.roadmap.length });
  });

  app.delete('/api/roadmap/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const data = readData();
    data.roadmap = (data.roadmap || []).filter((r: any) => r.id !== id);
    writeData(data);
    res.json({ success: true, id });
  });

  app.get('/api/updates', requireAuth, (req, res) => {
    const data = readData();
    res.json(data.updates || []);
  });

  app.post('/api/updates', requireAdmin, (req, res) => {
    const data = readData();
    data.updates = Array.isArray(req.body) ? req.body : [...(data.updates || []), req.body];
    writeData(data);
    res.json({ success: true, count: data.updates.length });
  });

  app.delete('/api/updates/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const data = readData();
    data.updates = (data.updates || []).filter((u: any) => u.id !== id);
    writeData(data);
    res.json({ success: true, id });
  });

  app.get('/api/rank-tiers', requireAuth, (req, res) => {
    const data = readData();
    res.json(data.rankTiers || []);
  });

  app.post('/api/rank-tiers', requireAdmin, (req, res) => {
    const data = readData();
    const incoming = Array.isArray(req.body) ? req.body : (req.body?.tiers || []);
    data.rankTiers = incoming;
    writeData(data);
    if (firestoreDb && Array.isArray(incoming)) {
      incoming.forEach((tier: any, idx: number) => {
        const docId = tier?.id ? String(tier.id) : `tier_${idx + 1}`;
        setDoc(doc(firestoreDb, 'rank_tiers', docId), { ...tier, id: docId }, { merge: true }).catch(() => {});
      });
    }
    res.json({ success: true, count: data.rankTiers.length, tiers: data.rankTiers });
  });

  // =========================================================================
  // ACTIVITY GUARD & SELF-SERVICE ENDPOINTS
  // =========================================================================

  app.post('/api/exam-sessions/start', requireAuth, (req, res) => {
    const user = (req as any).user;
    const { questionId } = req.body || {};
    const sessionId = `sess-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    activeExamSessions.set(sessionId, {
      sessionId,
      userId: user.id,
      serverStartAt: Date.now(),
      questionId
    });
    res.json({ success: true, sessionId, serverStartAt: Date.now() });
  });

  app.get('/api/activity/status', requireAuth, (req, res) => {
    const user = (req as any).user;
    const data = readData();
    const targetUser = (data.users || []).find((u: any) => u.id === user.id);
    if (!targetUser) return res.status(404).json({ error: 'User not found' });

    const nowIST = getISTDateInfo();
    let activity = data.userActivity?.[user.id];
    if (!activity) {
      activity = {
        userId: user.id,
        lastGenuineAnswerDate: nowIST.dateStr,
        missedDays: 0,
        activityStatus: 'ok',
        blockedAt: null,
        blockCount: 0,
        unblockedAt: null,
        integrityWarnings: 0,
        integrityWarningUnacknowledged: false,
        adminNote: ''
      };
      data.userActivity = data.userActivity || {};
      data.userActivity[user.id] = activity;
      writeData(data);
    }

    const evaluation = evaluateActivityStatus(targetUser, activity, nowIST);
    res.json({
      todayCounted: evaluation.todayCounted,
      missedDays: evaluation.missedDays,
      daysLeft: evaluation.daysLeft,
      blocked: false,
      blockedAt: null,
      pendingAppealStatus: 'none',
      appealMessage: null,
      integrityWarningUnacknowledged: false,
      integrityWarningCount: activity.integrityWarnings || 0,
      pausedUntil: null,
      cooldownUntil: null
    });
  });

  app.post('/api/activity/ack-warning', requireAuth, (req, res) => {
    const user = (req as any).user;
    const data = readData();
    if (data.userActivity?.[user.id]) {
      data.userActivity[user.id].integrityWarningUnacknowledged = false;
      writeData(data);
    }
    res.json({ success: true });
  });

  app.get('/api/appeal-questions', requireAuth, (req, res) => {
    const data = readData();
    res.json(data.appealQuestions || DEFAULT_APPEAL_QUESTIONS);
  });

  app.post('/api/appeals', requireAuth, (req, res) => {
    const user = (req as any).user;
    const { answers } = req.body || {};

    if (!Array.isArray(answers) || answers.length < 3 || answers.length > 5) {
      return res.status(400).json({ error: 'Appeals require between 3 and 5 answers.' });
    }

    const data = readData();
    const appealId = `appeal-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const newAppeal = {
      id: appealId,
      userId: user.id,
      userName: user.name || user.username || 'Candidate',
      answers,
      status: 'pending',
      submittedAt: new Date().toISOString(),
      decidedAt: null,
      decidedBy: null,
      adminMessage: null
    };

    data.unblockAppeals = [newAppeal, ...(data.unblockAppeals || [])];
    writeData(data);
    res.json({ success: true, appeal: newAppeal });
  });

  // Candidate Last Login Ping
  app.post('/api/login-activity/ping', requireAuth, (req, res) => {
    const user = (req as any).user;
    const { device } = req.body || {};
    const data = readData();
    data.loginActivity = data.loginActivity || {};

    const existing = data.loginActivity[user.id];
    if (existing && existing.lastLoginAt) {
      const elapsed = Date.now() - new Date(existing.lastLoginAt).getTime();
      if (elapsed < 10 * 60 * 1000) {
        return res.json({ success: true, deduped: true });
      }
    }

    const serverNow = new Date().toISOString();
    const record = {
      userId: user.id,
      lastLoginAt: serverNow,
      previousLoginAt: existing?.lastLoginAt || null,
      loginCount: (existing?.loginCount || 0) + 1,
      recentLogins: [serverNow, ...(existing?.recentLogins || [])].slice(0, 5),
      lastDevice: typeof device === 'string' ? device.trim().slice(0, 60) : 'Desktop · Other'
    };

    data.loginActivity[user.id] = record;
    writeData(data);
    res.json({ success: true, record });
  });

  // Site Notice: Authenticated candidate read
  app.get('/api/site-notice', requireAuth, (req, res) => {
    const data = readData();
    res.json(data.siteNotice || null);
  });

  // =========================================================================
  // ADMIN-ONLY ACTIVITY GUARD & NOTICE ENDPOINTS
  // =========================================================================

  app.post('/api/admin/site-notice', requireAdmin, (req, res) => {
    const data = readData();
    data.siteNotice = req.body;
    writeData(data);
    res.json({ success: true });
  });

  app.get('/api/appeals', requireAuth, (req, res) => {
    const user = (req as any).user;
    const data = readData();
    const allAppeals = data.unblockAppeals || [];
    if (user.role === 'ADMIN') {
      return res.json(allAppeals);
    }
    return res.json(allAppeals.filter((a: any) => a.userId === user.id));
  });

  app.get('/api/admin/appeals', requireAdmin, (req, res) => {
    const data = readData();
    res.json(data.unblockAppeals || []);
  });

  app.post('/api/admin/appeals/decide', requireAdmin, (req, res) => {
    const { appealId, decision, adminMessage } = req.body || {};
    const data = readData();
    const appeal = (data.unblockAppeals || []).find((a: any) => a.id === appealId);
    if (!appeal) return res.status(404).json({ error: 'Appeal not found' });

    appeal.status = decision === 'approve' ? 'approved' : 'rejected';
    appeal.decidedAt = new Date().toISOString();
    appeal.decidedBy = (req as any).user.username;
    appeal.adminMessage = adminMessage || null;

    writeData(data);
    res.json({ success: true, appeal });
  });

  app.get(['/api/admin/integrity-flags', '/api/integrity-flags'], requireAdmin, (req, res) => {
    const data = readData();
    res.json(data.integrityFlags || []);
  });

  app.post('/api/admin/integrity-flags/decide', requireAdmin, (req, res) => {
    const { flagId, decision } = req.body || {};
    const data = readData();
    const flag = (data.integrityFlags || []).find((f: any) => f.id === flagId);
    if (!flag) return res.status(404).json({ error: 'Flag not found' });

    flag.adminDecision = decision;
    writeData(data);
    res.json({ success: true, flag });
  });

  app.post('/api/admin/activity/reset-warnings', requireAdmin, (req, res) => {
    const { userId } = req.body || {};
    const data = readData();
    if (data.userActivity?.[userId]) {
      data.userActivity[userId].integrityWarnings = 0;
      data.userActivity[userId].integrityWarningUnacknowledged = false;
      writeData(data);
    }
    res.json({ success: true });
  });

  app.post('/api/admin/activity/pause', requireAdmin, (req, res) => {
    res.json({ success: true, message: 'Activity pause updated' });
  });

  app.post('/api/admin/activity/manual-block', requireAdmin, (req, res) => {
    res.json({ success: true, message: 'Platform accessible to all' });
  });

  app.post('/api/admin/activity/note', requireAdmin, (req, res) => {
    const { userId, note } = req.body || {};
    const data = readData();
    if (data.userActivity?.[userId]) {
      data.userActivity[userId].adminNote = String(note || '').slice(0, 500);
      writeData(data);
    }
    res.json({ success: true });
  });

  app.post('/api/admin/appeal-questions', requireAdmin, (req, res) => {
    const data = readData();
    data.appealQuestions = Array.isArray(req.body) ? req.body : data.appealQuestions;
    writeData(data);
    res.json({ success: true, appealQuestions: data.appealQuestions });
  });

  app.get('/api/admin/activity-users', requireAdmin, (req, res) => {
    const data = readData();
    const records = (data.users || [])
      .filter((u: any) => u.role !== 'ADMIN')
      .map((u: any) => ({
        user: safeUserProjection(u, true),
        activity: data.userActivity?.[u.id] || null
      }));
    res.json(records);
  });

  app.get(['/api/admin/login-activity', '/api/login-activity'], requireAdmin, (req, res) => {
    const data = readData();
    const records = (data.users || []).map((u: any) => {
      const act = data.loginActivity?.[u.id];
      return {
        userId: u.id,
        name: u.name || u.username || 'Candidate',
        username: u.username,
        role: u.role || 'STUDENT',
        status: u.status,
        isActive: Boolean(u.isActive),
        registeredDate: u.registeredDate || u.createdAt,
        lastLoginAt: act?.lastLoginAt || null,
        previousLoginAt: act?.previousLoginAt || null,
        loginCount: act?.loginCount || 0,
        recentLogins: act?.recentLogins || [],
        lastDevice: act?.lastDevice || null
      };
    });
    res.json({ success: true, records, trackingStartDate: '28 Oct 2026' });
  });

  app.get('/api/telegram/admin/summary', requireAdmin, (req, res) => {
    res.json({ enabled: false, summary: null });
  });

  // Practice endpoint
  app.post('/api/evaluate', requireAuth, (req, res) => {
    res.json({ success: true, message: 'Platform is dedicated solely to authentic CBT writing practice.' });
  });

  // Unmatched API routes return 404
  app.all('/api/*', (req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  // 6. SPA / Static Serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      root: PROJECT_ROOT,
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(PROJECT_ROOT, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Generic 500 error handler that never leaks stack traces or file paths
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('[Unhandled Server Error]:', err?.message || err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Shared CBT Terminal Server is operating securely on http://0.0.0.0:${PORT}`);
  });

  server.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`[Server Notice] Port ${PORT} is already in use by active listener. Continuing execution.`);
    } else {
      console.error('[Server Error]:', err?.message || err);
    }
  });
}

startServer();
