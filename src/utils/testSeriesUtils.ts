/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ComputedLiveState, ScheduleMode, PublicationStatus, RevealAnswersMode } from '../types/testSeries';

/**
 * Format a UTC ISO timestamp into Indian Standard Time (IST)
 */
export function formatToIST(utcIsoString?: string | null, includeSeconds = false): string {
  if (!utcIsoString) return 'Not Scheduled';
  try {
    const date = new Date(utcIsoString);
    if (isNaN(date.getTime())) return 'Invalid Date';

    const options: Intl.DateTimeFormatOptions = {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    };

    if (includeSeconds) {
      options.second = '2-digit';
    }

    const formatter = new Intl.DateTimeFormat('en-IN', options);
    return `${formatter.format(date)} IST`;
  } catch {
    return 'Invalid Date';
  }
}

/**
 * Convert local datetime-local input string (YYYY-MM-DDTHH:mm) assuming IST to UTC ISO string
 */
export function istInputToUTC(istDateTimeStr: string): string {
  if (!istDateTimeStr) return '';
  // Append +05:30 to interpret as IST
  const withOffset = istDateTimeStr.includes('+') ? istDateTimeStr : `${istDateTimeStr}:00+05:30`;
  const d = new Date(withOffset);
  return d.toISOString();
}

/**
 * Convert a UTC ISO string to YYYY-MM-DDTHH:mm formatted for datetime-local in IST
 */
export function utcToISTInput(utcIsoString?: string | null): string {
  if (!utcIsoString) return '';
  try {
    const d = new Date(utcIsoString);
    if (isNaN(d.getTime())) return '';
    
    // Convert to IST timestamp
    const istTime = new Date(d.getTime() + (5.5 * 60 * 60 * 1000));
    return istTime.toISOString().slice(0, 16);
  } catch {
    return '';
  }
}

/**
 * Compute the live state of a test based on the current server/client time
 * Strict rule: If opensAt is in the future, the test is strictly 'upcoming' and cannot be live.
 */
export function computeTestLiveState(
  status: PublicationStatus,
  scheduleMode: ScheduleMode,
  opensAt?: string | null,
  closesAt?: string | null,
  currentTimestampMs: number = Date.now()
): ComputedLiveState {
  if (status === 'draft') return 'draft';
  if (status === 'archived') return 'archived';

  const openMs = opensAt ? new Date(opensAt).getTime() : 0;
  const closeMs = closesAt ? new Date(closesAt).getTime() : 0;

  // Strict check: if a scheduled opening time is set and we haven't reached it, it is UPCOMING!
  if (openMs > 0 && currentTimestampMs < openMs) {
    return 'upcoming';
  }

  // If a scheduled closing time is set and we have passed it, it is CLOSED!
  if (closeMs > 0 && currentTimestampMs >= closeMs) {
    return 'closed';
  }

  return 'live';
}

/**
 * Get human-readable relative time or countdown to opensAt / closesAt
 */
export function getScheduleTimeRemaining(
  state: ComputedLiveState,
  opensAt?: string | null,
  closesAt?: string | null,
  nowMs: number = Date.now()
): string {
  if (state === 'upcoming' && opensAt) {
    const diff = new Date(opensAt).getTime() - nowMs;
    if (diff <= 0) return 'Going live now...';
    return `Opens in ${formatDiffDuration(diff)}`;
  }
  if (state === 'live' && closesAt) {
    const diff = new Date(closesAt).getTime() - nowMs;
    if (diff <= 0) return 'Closing soon...';
    return `Closes in ${formatDiffDuration(diff)}`;
  }
  if (state === 'closed') {
    return closesAt ? `Closed on ${formatToIST(closesAt)}` : 'Closed';
  }
  return 'Available 24/7 (On-Demand)';
}

function formatDiffDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

/**
 * Shuffles array deterministically or pseudo-randomly
 */
export function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Determine whether question texts, option details, correct answers, and explanations
 * can be revealed to a candidate for review or post-submission scorecard.
 *
 * Strict Security Policy:
 * 1. Admin users can always review questions.
 * 2. If a test is scheduled (or has opensAt/closesAt):
 *    - If current time < opensAt -> CANNOT reveal (upcoming test).
 *    - If closesAt is set and current time < closesAt -> CANNOT reveal (test window still active/ongoing).
 *    - If closesAt is set and current time >= closesAt -> CAN reveal.
 *    - If closesAt is missing and revealAnswers === 'after_close' -> CANNOT reveal (must have closed).
 *    - If closesAt is missing and revealAnswers === 'after_submit' -> CAN reveal only after opensAt.
 * 3. If a test is Always Live (on-demand):
 *    - If revealAnswers === 'after_submit' -> CAN reveal.
 *    - If revealAnswers === 'after_close' and closesAt is set -> CAN reveal when current time >= closesAt.
 */
export function checkCanRevealQuestions(
  test: {
    scheduleMode?: ScheduleMode;
    revealAnswers?: RevealAnswersMode;
    opensAt?: string | null;
    closesAt?: string | null;
  },
  userRole?: string,
  nowMs: number = Date.now()
): boolean {
  if (userRole === 'ADMIN') return true;

  const opensAtMs = test.opensAt ? new Date(test.opensAt).getTime() : 0;
  const closesAtMs = test.closesAt ? new Date(test.closesAt).getTime() : 0;
  const isScheduled = test.scheduleMode === 'scheduled' || opensAtMs > 0 || closesAtMs > 0;

  // 1. If opening time is in the future, never reveal
  if (opensAtMs > 0 && nowMs < opensAtMs) {
    return false;
  }

  // 2. Scheduled test logic
  if (isScheduled) {
    if (closesAtMs > 0) {
      return nowMs >= closesAtMs;
    }
    if (test.revealAnswers === 'after_close') {
      return false;
    }
    return test.revealAnswers === 'after_submit' && (opensAtMs === 0 || nowMs >= opensAtMs);
  }

  // 3. Always live (on-demand) logic
  if (test.revealAnswers === 'after_submit') {
    return true;
  }
  if (test.revealAnswers === 'after_close' && closesAtMs > 0) {
    return nowMs >= closesAtMs;
  }

  return false;
}
