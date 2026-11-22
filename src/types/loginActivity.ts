/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface UserLoginActivity {
  userId: string;
  lastLoginAt: string; // UTC ISO 8601 string
  previousLoginAt: string | null; // UTC ISO 8601 string or null
  loginCount: number;
  recentLogins: string[]; // Up to 5 most recent UTC ISO strings
  lastDevice: string; // e.g., "Mobile · Chrome" or "Desktop · Safari"
}

export interface AdminLoginActivityRecord {
  userId: string;
  name: string;
  username: string;
  email?: string;
  role: 'STUDENT' | 'ADMIN' | string;
  status?: string;
  isActive: boolean;
  registeredDate?: string;
  lastLoginAt: string | null;
  previousLoginAt: string | null;
  loginCount: number;
  recentLogins: string[];
  lastDevice: string | null;
  daysSinceLastLogin: number | null; // IST calendar day diff; null if never
}

export interface LoginActivitySummary {
  totalCandidates: number;
  activeToday: number;
  inactive3Plus: number;
  inactive5Plus: number;
  neverLoggedIn: number;
}

export type LoginActivityFilter = 'all' | 'today' | '3days' | '5days' | 'never';
export type LoginActivitySort = 'newest' | 'oldest' | 'inactive_desc' | 'name_asc';
