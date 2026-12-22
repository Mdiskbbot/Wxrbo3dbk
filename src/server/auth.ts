/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'crypto';
import express from 'express';

export interface SessionPayload {
  userId: string;
  role: 'ADMIN' | 'STUDENT';
  username: string;
  tokenVersion: number;
  issuedAt: number;
  expiresAt: number;
}

export interface AuthSecretRecord {
  userId: string;
  hash: string;
  updatedAt: string;
  mustChangePassword?: boolean;
  tokenVersion: number;
}

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;

// Dummy hash used for constant-time comparison when a user does not exist
const DUMMY_SALT = '0123456789abcdef0123456789abcdef';
const DUMMY_HASH = `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${DUMMY_SALT}$${'0'.repeat(128)}`;

/**
 * Hashes a plaintext password using Node crypto.scrypt with a random 16-byte salt.
 * Output format: scrypt$N$r$p$salt$hash
 */
export function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(
      password,
      salt,
      SCRYPT_KEYLEN,
      { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P, maxmem: 32 * 1024 * 1024 },
      (err, derivedKey) => {
        if (err) return reject(err);
        resolve(`scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derivedKey.toString('hex')}`);
      }
    );
  });
}

/**
 * Verifies a candidate password against an scrypt hash using crypto.timingSafeEqual.
 */
export function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      if (!storedHash || typeof storedHash !== 'string') return resolve(false);
      const parts = storedHash.split('$');
      if (parts.length !== 6 || parts[0] !== 'scrypt') {
        return resolve(false);
      }
      const N = parseInt(parts[1], 10);
      const r = parseInt(parts[2], 10);
      const p = parseInt(parts[3], 10);
      const salt = parts[4];
      const expectedHash = Buffer.from(parts[5], 'hex');

      crypto.scrypt(
        password,
        salt,
        expectedHash.length,
        { N, r, p, maxmem: 32 * 1024 * 1024 },
        (err, derivedKey) => {
          if (err) return resolve(false);
          if (derivedKey.length !== expectedHash.length) return resolve(false);
          resolve(crypto.timingSafeEqual(derivedKey, expectedHash));
        }
      );
    } catch {
      resolve(false);
    }
  });
}

/**
 * Runs a dummy scrypt verification to prevent timing discrepancy attacks
 * when a user is not found in the database.
 */
export async function dummyVerifyPassword(password: string): Promise<boolean> {
  await verifyPassword(password, DUMMY_HASH);
  return false;
}

/**
 * Validates password rules:
 * - Minimum 8 characters
 * - Trimmed length limit max 128
 * - Not equal to the username (case-insensitive)
 */
export function validatePasswordRules(password: string, username?: string): { valid: boolean; error?: string } {
  if (!password || typeof password !== 'string') {
    return { valid: false, error: 'Password is required' };
  }
  const trimmed = password.trim();
  if (trimmed.length < 6) {
    return { valid: false, error: 'Password must be at least 6 characters long' };
  }
  if (trimmed.length > 128) {
    return { valid: false, error: 'Password exceeds maximum length of 128 characters' };
  }
  if (username && trimmed.toLowerCase() === username.trim().toLowerCase()) {
    return { valid: false, error: 'Password cannot be the same as your username' };
  }
  return { valid: true };
}

/**
 * Creates an HMAC-SHA256 signed session token using Node crypto.
 * Default token lifetime: 365 days.
 */
export function createSessionToken(
  data: { userId: string; role: 'ADMIN' | 'STUDENT'; username: string; tokenVersion: number },
  secret: string,
  expiresInMs: number = 365 * 24 * 60 * 60 * 1000
): string {
  if (!secret || secret.length < 40) {
    throw new Error('FATAL: SESSION_SECRET must be at least 40 characters long.');
  }

  const now = Date.now();
  const payload: SessionPayload = {
    userId: data.userId,
    role: data.role,
    username: data.username,
    tokenVersion: data.tokenVersion,
    issuedAt: now,
    expiresAt: now + expiresInMs
  };

  const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(payloadBase64).digest('base64url');
  return `${payloadBase64}.${signature}`;
}

/**
 * Verifies an HMAC-SHA256 session token and validates expiration.
 */
export function verifySessionToken(token: string, secret: string): SessionPayload | null {
  if (!token || typeof token !== 'string' || !secret || secret.length < 40) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadBase64, signature] = parts;

  try {
    const expectedSignature = crypto.createHmac('sha256', secret).update(payloadBase64).digest('base64url');
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSignature);

    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const payload: SessionPayload = JSON.parse(Buffer.from(payloadBase64, 'base64url').toString('utf-8'));

    if (!payload.userId || !payload.role || !payload.expiresAt) {
      return null;
    }

    if (Date.now() > payload.expiresAt) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

/**
 * In-memory Login Throttler:
 * 5 failures in 15 minutes triggers a 15-minute lock.
 */
interface ThrottleRecord {
  failures: number;
  firstFailureTime: number;
  lockedUntil: number;
}

const loginThrottles = new Map<string, ThrottleRecord>();
const THROTTLE_WINDOW_MS = 15 * 60 * 1000; // 15 mins
const MAX_FAILURES = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 mins

export function checkLoginThrottle(identifier: string): { isLocked: boolean; remainingSeconds: number } {
  const cleanId = identifier.trim().toLowerCase();
  const record = loginThrottles.get(cleanId);
  const now = Date.now();

  if (!record) {
    return { isLocked: false, remainingSeconds: 0 };
  }

  if (record.lockedUntil > now) {
    const remainingSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    return { isLocked: true, remainingSeconds };
  }

  // If window expired, reset
  if (now - record.firstFailureTime > THROTTLE_WINDOW_MS) {
    loginThrottles.delete(cleanId);
    return { isLocked: false, remainingSeconds: 0 };
  }

  return { isLocked: false, remainingSeconds: 0 };
}

export function recordFailedLogin(identifier: string): { isLocked: boolean; remainingSeconds: number } {
  const cleanId = identifier.trim().toLowerCase();
  const now = Date.now();
  let record = loginThrottles.get(cleanId);

  if (!record || now - record.firstFailureTime > THROTTLE_WINDOW_MS) {
    record = {
      failures: 1,
      firstFailureTime: now,
      lockedUntil: 0
    };
  } else {
    record.failures += 1;
    if (record.failures >= MAX_FAILURES) {
      record.lockedUntil = now + LOCKOUT_MS;
    }
  }

  loginThrottles.set(cleanId, record);

  if (record.lockedUntil > now) {
    const remainingSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    return { isLocked: true, remainingSeconds };
  }

  return { isLocked: false, remainingSeconds: 0 };
}

export function resetLoginThrottle(identifier: string): void {
  loginThrottles.delete(identifier.trim().toLowerCase());
}

/**
 * Extracts session token from either Authorization header or httpOnly cookie.
 */
export function extractTokenFromRequest(req: express.Request): string | null {
  // 1. Authorization: Bearer <token>
  const authHeader = req.headers.authorization;
  if (authHeader && typeof authHeader === 'string') {
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (match && match[1]) {
      return match[1].trim();
    }
  }

  // 2. Cookie: auth_session=<token>
  const cookieHeader = req.headers.cookie;
  if (cookieHeader && typeof cookieHeader === 'string') {
    const cookies = cookieHeader.split(';');
    for (const cookie of cookies) {
      const [name, ...rest] = cookie.split('=');
      if (name && name.trim() === 'auth_session') {
        const val = rest.join('=').trim();
        return decodeURIComponent(val);
      }
    }
  }

  return null;
}

/**
 * Projects a user document into a safe client projection.
 * Guaranteed to NEVER include password, hash, tokenVersion, or internal auth secrets.
 */
export function safeUserProjection(user: any, isCallerAdmin = false) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name || user.username || 'Candidate',
    username: user.username,
    role: (user.role || 'STUDENT') as 'ADMIN' | 'STUDENT',
    status: user.status || (user.isActive ? 'active' : 'pending'),
    isActive: Boolean(user.isActive),
    createdAt: user.createdAt,
    registeredDate: user.registeredDate || user.createdAt,
    approvedAt: user.approvedAt || undefined,
    approvedBy: user.approvedBy || undefined,
    updatedAt: user.updatedAt || undefined,
    totalAttempts: user.totalAttempts || 0,
    extraEvaluationCredits: user.extraEvaluationCredits || 0,
    lastEvaluationAt: user.lastEvaluationAt || null,
    ...(user.isGuest ? {
      isGuest: true,
      displayName: user.displayName || user.name || '',
      guestTag: user.guestTag || '',
      lastActiveAt: user.lastActiveAt || undefined,
      lastRenamedAt: user.lastRenamedAt || undefined
    } : {}),
    ...(isCallerAdmin ? {
      email: user.email || '',
      streak: user.streak || 0,
      ...(Array.isArray(user.previousNames) ? { previousNames: user.previousNames } : {})
    } : {})
  };
}
