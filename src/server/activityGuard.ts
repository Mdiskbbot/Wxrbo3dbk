/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { countWords } from '../utils/wordCounter';

/**
 * Server-only Daily Activity Guard configuration constants.
 * NEVER expose these thresholds, speeds, or limits to client bundles or responses.
 */
export const ACTIVITY_CONFIG = {
  BLOCK_AFTER_DAYS: 5,
  MIN_GENUINE_WPM: 15,
  MAX_GENUINE_WPM: 50,
  PASTE_ATTEMPT_FLAG_COUNT: 3,
  MAX_SINGLE_INSERT_CHARS: 60,
  WARN_ON_LOW_SPEED: false,
  APPEAL_MIN_WORDS_PER_ANSWER: 15,
  APPEAL_MAX_WORDS_PER_ANSWER: 150,
  APPEAL_COOLDOWN_HOURS_AFTER_REJECT: 12,
  GENUINE_MIN_WORDS_STANDARD: 100,
  GENUINE_MIN_WORDS_PRECIS: 60,
};

export const DEFAULT_APPEAL_QUESTIONS = [
  {
    id: 'aq-1',
    question: 'Why did you stop practicing for the last few days? Please be honest.',
    minWords: 15,
    maxWords: 150
  },
  {
    id: 'aq-2',
    question: 'Why do you want to become an RBI Grade B officer?',
    minWords: 15,
    maxWords: 150
  },
  {
    id: 'aq-3',
    question: 'What is your target exam year, and how many hours can you give to practice each day?',
    minWords: 15,
    maxWords: 150
  },
  {
    id: 'aq-4',
    question: 'Which paper or topic do you find most difficult right now?',
    minWords: 15,
    maxWords: 150
  },
  {
    id: 'aq-5',
    question: 'What will you do differently to practice every day from now on?',
    minWords: 15,
    maxWords: 150
  }
];

/**
 * Returns current server time converted strictly to Asia/Kolkata (IST).
 * Supports process.env.ACTIVITY_TIME_OVERRIDE for automated edge-case simulation.
 */
export function getISTDateInfo(override?: string): { now: Date; dateStr: string; hours: number; minutes: number } {
  let now = new Date();
  if (process.env.ACTIVITY_TIME_OVERRIDE) {
    const parsed = new Date(process.env.ACTIVITY_TIME_OVERRIDE);
    if (!isNaN(parsed.getTime())) {
      now = parsed;
    }
  } else if (override) {
    const parsed = new Date(override);
    if (!isNaN(parsed.getTime())) {
      now = parsed;
    }
  }

  // Format explicitly in Asia/Kolkata
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  });

  const parts = formatter.formatToParts(now);
  const getPart = (type: string) => parts.find(p => p.type === type)?.value || '00';
  const year = getPart('year');
  const month = getPart('month');
  const day = getPart('day');
  const hours = parseInt(getPart('hour'), 10);
  const minutes = parseInt(getPart('minute'), 10);
  const dateStr = `${year}-${month}-${day}`;

  return { now, dateStr, hours, minutes };
}

/**
 * Calculates calendar day offset in Asia/Kolkata (IST).
 * offsetDays = -1 returns yesterday's IST date string YYYY-MM-DD.
 */
export function getISTDateOffset(offsetDays: number, override?: string): string {
  const { now } = getISTDateInfo(override);
  const shifted = new Date(now.getTime() + offsetDays * 86400000);
  return getISTDateInfo(shifted.toISOString()).dateStr;
}

/**
 * Calculates completed calendar days between two IST date strings (YYYY-MM-DD).
 */
export function getDaysDifferenceIST(olderDateStr: string, newerDateStr: string): number {
  if (!olderDateStr || !newerDateStr) return 0;
  const [y1, m1, d1] = olderDateStr.split('-').map(Number);
  const [y2, m2, d2] = newerDateStr.split('-').map(Number);
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  const diffMs = utc2 - utc1;
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Checks whether user is exempt from activity tracking (Admin, Unapproved, Paused).
 */
export function isUserExempt(user: any, activity?: any, nowISTDateStr?: string): boolean {
  if (!user) return true;
  if (user.role === 'ADMIN') return true;
  if (!user.isActive) return true;
  if (activity && activity.pausedUntil) {
    if (activity.pausedUntil >= (nowISTDateStr || '')) {
      return true;
    }
  }
  return false;
}

/**
 * Evaluates current activity status: todayCounted, missedDays, daysLeft, shouldBlock.
 */
export function evaluateActivityStatus(
  user: any,
  activity: any,
  nowIST: { now: Date; dateStr: string }
): {
  todayCounted: boolean;
  missedDays: number;
  daysLeft: number;
  shouldBlock: boolean;
} {
  const isExempt = isUserExempt(user, activity, nowIST.dateStr);

  const todayCounted = activity?.lastGenuineAnswerDate === nowIST.dateStr;

  let baselineDate = activity?.lastGenuineAnswerDate;
  if (!baselineDate) {
    // Fall back to account approval date or creation date
    const userDate = user.approvedAt || user.createdAt;
    if (userDate) {
      baselineDate = getISTDateInfo(userDate).dateStr;
    } else {
      baselineDate = nowIST.dateStr;
    }
  }

  const diff = getDaysDifferenceIST(baselineDate, nowIST.dateStr);
  const missedDays = todayCounted ? 0 : Math.max(0, diff - 1);
  const daysLeft = Math.max(0, ACTIVITY_CONFIG.BLOCK_AFTER_DAYS - missedDays);
  // Auto-blocking permanently disabled — platform accessible to all
  const shouldBlock = false;

  return {
    todayCounted,
    missedDays,
    daysLeft,
    shouldBlock: false
  };
}

/**
 * Server-authoritative genuine answer evaluator.
 * Returns verdict { counted, integrityWarning, reasonCodes, computedWpm, words, elapsedSeconds, counters }.
 */
export function evaluateAttemptVerdict(
  attempt: any,
  sessionServerStartAt: number | null | undefined,
  serverNowMs: number
): {
  counted: boolean;
  integrityWarning: boolean;
  reasonCodes: string[];
  computedWpm: number;
  words: number;
  elapsedSeconds: number;
  counters: Record<string, any>;
} {
  const words = countWords(attempt.answer || '');
  
  // Calculate server-measured elapsed time
  let elapsedSeconds = attempt.timeTakenSeconds || 0;
  if (sessionServerStartAt && sessionServerStartAt > 0) {
    const measured = Math.round((serverNowMs - sessionServerStartAt) / 1000);
    if (measured > 5) {
      elapsedSeconds = measured;
    }
  }

  const minutes = Math.max(0.5, elapsedSeconds / 60);
  const computedWpm = Math.round(words / minutes);

  const reasonCodes: string[] = [];
  let integrityWarning = false;

  const minWordsRequired = attempt.attemptType === 'precis'
    ? ACTIVITY_CONFIG.GENUINE_MIN_WORDS_PRECIS
    : ACTIVITY_CONFIG.GENUINE_MIN_WORDS_STANDARD;

  // 1. Minimum effort check
  if (words < minWordsRequired) {
    reasonCodes.push('MIN_WORDS_UNMET');
  }

  // 2. High speed check
  if (computedWpm > ACTIVITY_CONFIG.MAX_GENUINE_WPM) {
    reasonCodes.push('SPEED_HIGH');
    integrityWarning = true;
  }

  // 3. Low speed check (counted=false, integrity warning only if config enabled)
  if (computedWpm < ACTIVITY_CONFIG.MIN_GENUINE_WPM) {
    reasonCodes.push('SPEED_LOW');
    if (ACTIVITY_CONFIG.WARN_ON_LOW_SPEED) {
      integrityWarning = true;
    }
  }

  // 4. Client integrity counters
  const meta = attempt.clientMeta || attempt.meta || {};
  const pasteAttempts = Number(meta.pasteAttempts) || 0;
  const dropEvents = Number(meta.dropEvents) || 0;
  const maxSingleInsertChars = Number(meta.maxSingleInsertChars) || 0;
  const trackedDeltaLength = Number(meta.trackedDeltaLength) || 0;
  const answerLength = (attempt.answer || '').length;

  if (pasteAttempts >= ACTIVITY_CONFIG.PASTE_ATTEMPT_FLAG_COUNT) {
    reasonCodes.push('PASTE_ATTEMPTS');
    integrityWarning = true;
  }

  if (dropEvents > 0) {
    reasonCodes.push('DROP_EVENT');
    integrityWarning = true;
  }

  if (maxSingleInsertChars > ACTIVITY_CONFIG.MAX_SINGLE_INSERT_CHARS) {
    reasonCodes.push('BIG_INSERT');
    integrityWarning = true;
  }

  // Check length reconciliation if delta length was tracked
  if (trackedDeltaLength > 0 && Math.abs(answerLength - trackedDeltaLength) > 40) {
    reasonCodes.push('LENGTH_MISMATCH');
    integrityWarning = true;
  }

  const counted = reasonCodes.length === 0;

  return {
    counted,
    integrityWarning,
    reasonCodes,
    computedWpm,
    words,
    elapsedSeconds,
    counters: {
      pasteAttempts,
      dropEvents,
      maxSingleInsertChars,
      trackedDeltaLength,
      answerLength,
      focusLossCount: Number(meta.focusLossCount) || 0
    }
  };
}
