/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User } from '../types';
import { 
  AdminLoginActivityRecord, 
  LoginActivitySummary, 
  UserLoginActivity 
} from '../types/loginActivity';
import { authFetch } from '../utils/storage';

const SESSION_PING_KEY_PREFIX = 'lastLoginPingDone_v1_';
export const TRACKING_START_DATE = '28 Oct 2026';

/**
 * Computes a coarse, privacy-friendly device label from navigator.userAgent.
 * Output format: "Mobile · Chrome", "Desktop · Safari", "Tablet · Firefox", etc.
 * Never collects IP address, location, or detailed hardware fingerprints.
 */
export function getCoarseDeviceLabel(): string {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'Desktop · Other';
  }

  const ua = navigator.userAgent || '';
  
  // 1. Coarse Device Type
  let deviceType: 'Mobile' | 'Tablet' | 'Desktop' = 'Desktop';
  const isTablet = /(ipad|tablet|(android(?!.*mobile))|(windows(?!.*phone)(.*touch))|kindle|playbook|silk)/i.test(ua);
  const isMobile = /(mobi|ipod|iphone|android.*mobile|blackberry|iemobile|opera mini)/i.test(ua);

  if (isTablet) {
    deviceType = 'Tablet';
  } else if (isMobile) {
    deviceType = 'Mobile';
  } else {
    deviceType = 'Desktop';
  }

  // 2. Coarse Browser Family
  let browser: 'Chrome' | 'Safari' | 'Firefox' | 'Edge' | 'Other' = 'Other';
  if (/edg([ea]|ios)?\//i.test(ua)) {
    browser = 'Edge';
  } else if (/firefox|fxios/i.test(ua)) {
    browser = 'Firefox';
  } else if (/chrome|crios/i.test(ua)) {
    browser = 'Chrome';
  } else if (/safari/i.test(ua) && !/chrome|crios|edg/i.test(ua)) {
    browser = 'Safari';
  } else {
    browser = 'Other';
  }

  return `${deviceType} · ${browser}`;
}

/**
 * Sends a silent, one-time ping per browser session when a candidate's user panel loads.
 * Fail-safe: Any failure is silently caught. Never throws, never displays UI errors, never blocks.
 */
export async function sendLoginPing(user: User | null | undefined): Promise<void> {
  if (!user || !user.id) return;

  // Skip pending, unapproved, or disabled users
  if (user.status === 'pending' || user.isActive === false) {
    return;
  }

  try {
    const sessionKey = `${SESSION_PING_KEY_PREFIX}${user.id}`;
    if (sessionStorage.getItem(sessionKey) === 'true') {
      // Already pinged in this browser session
      return;
    }

    // Mark session first to guard against race conditions
    sessionStorage.setItem(sessionKey, 'true');

    const device = getCoarseDeviceLabel();

    await authFetch('/api/login-activity/ping', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        userId: user.id,
        device
      })
    });
  } catch {
    // Fail-safe: silent pass
  }
}

/**
 * Converts a UTC ISO string to IST formatted string: "28 Oct 2026, 7:42 PM"
 */
export function formatISTDateTime(utcIso: string | null | undefined): string {
  if (!utcIso) return '—';
  try {
    const date = new Date(utcIso);
    if (isNaN(date.getTime())) return '—';
    return date.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  } catch {
    return '—';
  }
}

/**
 * Relative time formatter (e.g., "Just now", "15m ago", "2h ago", "1d ago")
 */
export function formatRelativeTime(utcIso: string | null | undefined): string {
  if (!utcIso) return '';
  try {
    const time = new Date(utcIso).getTime();
    if (isNaN(time)) return '';
    const diffMs = Date.now() - time;
    if (diffMs < 0) return 'Just now';

    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 30) return `${diffDays}d ago`;

    const diffMonths = Math.floor(diffDays / 30);
    return `${diffMonths}mo ago`;
  } catch {
    return '';
  }
}

/**
 * Computes calendar day difference between current IST day and the target date in IST.
 * Returns null if utcIso is null or invalid.
 * 0 = Today
 * 1 = 1 day ago
 * 2 = 2 days ago, etc.
 */
export function getISTDateDiffDays(utcIso: string | null | undefined): number | null {
  if (!utcIso) return null;
  try {
    const target = new Date(utcIso);
    if (isNaN(target.getTime())) return null;

    // Get YYYY-MM-DD in Asia/Kolkata
    const targetISTStr = target.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const nowISTStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

    const [tY, tM, tD] = targetISTStr.split('-').map(Number);
    const [nY, nM, nD] = nowISTStr.split('-').map(Number);

    const targetDate = new Date(Date.UTC(tY, tM - 1, tD));
    const nowDate = new Date(Date.UTC(nY, nM - 1, nD));

    const diffDays = Math.round((nowDate.getTime() - targetDate.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays < 0 ? 0 : diffDays;
  } catch {
    return null;
  }
}

export interface StatusChipStyle {
  label: string;
  colorClass: string;
  badgeBg: string;
  badgeBorder: string;
  dotColor: string;
}

/**
 * Returns color-coded status styling based on IST days since last login:
 * Green: Logged in today
 * Blue: 1 to 2 days ago
 * Amber: 3 to 4 days ago
 * Red: 5+ days ago
 * Grey: Never logged in since tracking began
 */
export function getStatusChipStyle(days: number | null): StatusChipStyle {
  if (days === null) {
    return {
      label: 'Never',
      colorClass: 'text-slate-600',
      badgeBg: 'bg-slate-100',
      badgeBorder: 'border-slate-300',
      dotColor: 'bg-slate-400'
    };
  }

  if (days === 0) {
    return {
      label: 'Today',
      colorClass: 'text-emerald-800',
      badgeBg: 'bg-emerald-50',
      badgeBorder: 'border-emerald-300',
      dotColor: 'bg-emerald-500'
    };
  }

  if (days <= 2) {
    return {
      label: `${days}d ago`,
      colorClass: 'text-blue-800',
      badgeBg: 'bg-blue-50',
      badgeBorder: 'border-blue-300',
      dotColor: 'bg-blue-500'
    };
  }

  if (days <= 4) {
    return {
      label: `${days}d ago`,
      colorClass: 'text-amber-800',
      badgeBg: 'bg-amber-50',
      badgeBorder: 'border-amber-300',
      dotColor: 'bg-amber-500'
    };
  }

  return {
    label: `${days}d+ inactive`,
    colorClass: 'text-rose-800',
    badgeBg: 'bg-rose-50',
    badgeBorder: 'border-rose-300',
    dotColor: 'bg-rose-500'
  };
}

/**
 * Fetches login activity records for all users from authenticated server endpoint.
 */
export async function fetchAdminLoginActivity(_adminUser?: { id: string; username?: string; role: string }): Promise<{
  records: AdminLoginActivityRecord[];
  summary: LoginActivitySummary;
  trackingStartDate: string;
}> {
  try {
    const res = await authFetch('/api/admin/login-activity');

    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.records)) {
        return {
          records: data.records,
          summary: data.summary || computeSummary(data.records),
          trackingStartDate: data.trackingStartDate || TRACKING_START_DATE
        };
      }
    }
  } catch (err) {
    console.warn('fetchAdminLoginActivity: endpoint failed', err);
  }

  return {
    records: [],
    summary: computeSummary([]),
    trackingStartDate: TRACKING_START_DATE
  };
}

/**
 * Computes summary bar metrics for candidates.
 */
export function computeSummary(records: AdminLoginActivityRecord[]): LoginActivitySummary {
  const candidates = records.filter(r => r.role !== 'ADMIN');
  let activeToday = 0;
  let inactive3Plus = 0;
  let inactive5Plus = 0;
  let neverLoggedIn = 0;

  for (const c of candidates) {
    if (c.daysSinceLastLogin === null) {
      neverLoggedIn++;
    } else if (c.daysSinceLastLogin === 0) {
      activeToday++;
    } else if (c.daysSinceLastLogin >= 5) {
      inactive5Plus++;
      inactive3Plus++; // also 3+
    } else if (c.daysSinceLastLogin >= 3) {
      inactive3Plus++;
    }
  }

  return {
    totalCandidates: candidates.length,
    activeToday,
    inactive3Plus,
    inactive5Plus,
    neverLoggedIn
  };
}
