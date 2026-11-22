/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SiteNoticeConfig } from '../types/siteNotice';
import { authFetch } from '../utils/storage';

export const DEFAULT_SITE_NOTICE: SiteNoticeConfig = {
  enabled: true,
  title: 'Important Notice: Daily Writing Requirement',
  body: 'This platform is intended solely for candidates who are serious about RBI Grade B preparation and descriptive writing. Candidates who remain inactive or do not begin writing may have their accounts restricted, blocked or disabled. A minimum of one genuine answer per day (approximately 15 to 25 minutes of focused writing) is expected. We are committed to maintaining a disciplined practice environment and will not allocate platform resources to inactive accounts. If you are unable to commit to daily writing, this platform may not be suitable for you.',
  buttonText: 'I Understand',
  severity: 'red',
  frequency: 'every_login',
  updatedAt: new Date().toISOString(),
  updatedBy: 'System'
};

const NOTICE_CACHE_KEY = 'rbi_cached_site_notice';
const SESSION_DISMISS_PREFIX = 'rbi_site_notice_dismissed_sess_';
const DAILY_DISMISS_PREFIX = 'rbi_site_notice_dismissed_day_';

/**
 * Strips HTML tags and preserves plain text formatting
 */
function sanitizePlainText(input: string, maxLength: number): string {
  if (!input) return '';
  // Strip any HTML tags to enforce plain-text only
  const cleaned = input.replace(/<[^>]*>?/gm, '').trim();
  return cleaned.length > maxLength ? cleaned.substring(0, maxLength) : cleaned;
}

/**
 * Fetch the active site notice from server API with local fallback.
 * Fail-safe: Returns null on catastrophic failure, never throws.
 */
export async function fetchSiteNotice(): Promise<SiteNoticeConfig | null> {
  try {
    const res = await authFetch('/api/site-notice');
    if (res.ok) {
      const data = await res.json();
      if (data) {
        const config: SiteNoticeConfig = {
          enabled: typeof data.enabled === 'boolean' ? data.enabled : true,
          title: sanitizePlainText(data.title || DEFAULT_SITE_NOTICE.title, 120),
          body: sanitizePlainText(data.body || DEFAULT_SITE_NOTICE.body, 800),
          buttonText: sanitizePlainText(data.buttonText || DEFAULT_SITE_NOTICE.buttonText, 40),
          severity: (['red', 'amber', 'blue'].includes(data.severity as string) ? data.severity : 'red') as any,
          frequency: (['every_login', 'once_per_day'].includes(data.frequency as string) ? data.frequency : 'every_login') as any,
          updatedAt: data.updatedAt,
          updatedBy: data.updatedBy
        };

        try {
          localStorage.setItem(NOTICE_CACHE_KEY, JSON.stringify(config));
        } catch {}

        return config;
      }
    }

    // Return default or cached configuration
    try {
      const cached = localStorage.getItem(NOTICE_CACHE_KEY);
      if (cached) return JSON.parse(cached) as SiteNoticeConfig;
    } catch {}
    return DEFAULT_SITE_NOTICE;
  } catch (err) {
    console.warn('siteNoticeService: fetch failed, falling back to cached or default notice', err);
    try {
      const cached = localStorage.getItem(NOTICE_CACHE_KEY);
      if (cached) {
        return JSON.parse(cached) as SiteNoticeConfig;
      }
    } catch {}
    return DEFAULT_SITE_NOTICE;
  }
}

/**
 * Saves the site notice via authenticated admin endpoint. Enforces admin-only writes and input sanitization.
 */
export async function saveSiteNotice(
  config: SiteNoticeConfig,
  adminUser: { username: string; role: string }
): Promise<{ success: boolean; error?: string }> {
  // Strict role verification
  if (!adminUser || adminUser.role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized: Only system administrators can update the site notice.' };
  }

  try {
    const sanitizedTitle = sanitizePlainText(config.title, 120);
    const sanitizedBody = sanitizePlainText(config.body, 800);
    const sanitizedButton = sanitizePlainText(config.buttonText || 'I Understand', 40);

    if (!sanitizedTitle) {
      return { success: false, error: 'Notice title cannot be blank.' };
    }
    if (!sanitizedBody) {
      return { success: false, error: 'Notice body cannot be blank.' };
    }

    const payload: SiteNoticeConfig = {
      enabled: Boolean(config.enabled),
      title: sanitizedTitle,
      body: sanitizedBody,
      buttonText: sanitizedButton,
      severity: (['red', 'amber', 'blue'].includes(config.severity) ? config.severity : 'red') as any,
      frequency: (['every_login', 'once_per_day'].includes(config.frequency) ? config.frequency : 'every_login') as any,
      updatedAt: new Date().toISOString(),
      updatedBy: adminUser.username || 'Administrator'
    };

    const res = await authFetch('/api/admin/site-notice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return { success: false, error: errData.error || 'Failed to save notice to server.' };
    }

    try {
      localStorage.setItem(NOTICE_CACHE_KEY, JSON.stringify(payload));
    } catch {}

    return { success: true };
  } catch (err: any) {
    console.error('siteNoticeService: save failed', err);
    return { success: false, error: err?.message || 'Failed to save notice to server.' };
  }
}

/**
 * Checks if the current notice has been dismissed for the candidate.
 */
export function hasNoticeBeenDismissed(config: SiteNoticeConfig, userId: string): boolean {
  if (!userId) return false;
  try {
    if (config.frequency === 'once_per_day') {
      const today = new Date().toISOString().split('T')[0];
      const key = `${DAILY_DISMISS_PREFIX}${userId}_${today}`;
      return localStorage.getItem(key) === 'true';
    } else {
      // every_login (session-based)
      const key = `${SESSION_DISMISS_PREFIX}${userId}`;
      return sessionStorage.getItem(key) === 'true';
    }
  } catch {
    return false;
  }
}

/**
 * Marks the notice as dismissed for the candidate.
 */
export function markNoticeDismissed(config: SiteNoticeConfig, userId: string): void {
  if (!userId) return;
  try {
    if (config.frequency === 'once_per_day') {
      const today = new Date().toISOString().split('T')[0];
      const key = `${DAILY_DISMISS_PREFIX}${userId}_${today}`;
      localStorage.setItem(key, 'true');
    } else {
      const key = `${SESSION_DISMISS_PREFIX}${userId}`;
      sessionStorage.setItem(key, 'true');
    }
  } catch {}
}
