/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type NoticeSeverity = 'red' | 'amber' | 'blue';
export type NoticeFrequency = 'every_login' | 'once_per_day';

export interface SiteNoticeConfig {
  enabled: boolean;
  title: string;
  body: string;
  buttonText: string;
  severity: NoticeSeverity;
  frequency: NoticeFrequency;
  updatedAt?: string;
  updatedBy?: string;
}
