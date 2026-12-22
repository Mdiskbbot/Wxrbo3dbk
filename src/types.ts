/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum Role {
  ADMIN = 'ADMIN',
  STUDENT = 'STUDENT'
}

export interface User {
  id: string;
  username: string;
  passwordHash?: string; // legacy optional field, stripped in safe projections
  name: string;
  role: Role;
  isActive: boolean; // true if approved, false if pending or banned
  status?: 'pending' | 'active' | 'banned' | 'rejected'; // administrative lifecycle status
  totalAttempts: number;
  createdAt: string;
  extraEvaluationCredits?: number; // bonus AI evaluations unlocked via special code
  lastEvaluationAt?: string; // ISO string of last AI evaluation time
  approvedAt?: string;
  approvedBy?: string;
  isGuest?: boolean;
  displayName?: string;
  guestTag?: string;
  lastActiveAt?: string;
  lastRenamedAt?: string;
  previousNames?: string[];
}

export interface UnlockCode {
  id: string;
  code: string;
  bonusCredits: number;
  description?: string;
  isUsed?: boolean;
  usedBy?: string;
  usedAt?: string;
  createdAt: string;
}

export interface EvaluationResult {
  marksAwarded: number;
  totalMarks: number;
  scorePercentage: number;
  rbiBenchmark: 'Top 5%' | 'Top 10%' | 'Top 25%' | 'Average' | 'Below Average' | 'Bottom 20%';
  selectionReadiness: 'Level A - Not Ready' | 'Level B - Foundation Stage' | 'Level C - Developing' | 'Level D - Competitive' | 'Level E - Strongly Competitive' | 'Level F - Selection Level';
  whatWorked: string[];
  whatFailed: string[];
  missingPoints: string[];
  structuralAudit: {
    introCheck: string;
    bodyCheck: string;
    conclusionCheck: string;
  };
  languageAndTone: string;
  rbiOfficerMindset: string;
  examinerRemarks: string;
  targetedExercises: string[];
  rawMarkdown?: string;
  evaluatedAt: string;
}

export interface PrecisRubricBreakdown {
  contentCoverage: { score: number; max: number; remarks: string };
  concisenessOwnWords: { score: number; max: number; remarks: string };
  coherenceFlow: { score: number; max: number; remarks: string };
  languageGrammar: { score: number; max: number; remarks: string };
  wordLimitFormat: { score: number; max: number; remarks: string };
}

export interface PrecisEvaluation {
  totalMarks: number;
  marksAwarded: number;
  scorePercentage: number;
  rubric: PrecisRubricBreakdown;
  copiedWordsCount: number;
  copiedPercentage: number;
  copiedPhrases: string[];
  firstPersonWords: string[];
  hasDirectQuotes: boolean;
  sentenceCount: number;
  wordCount: number;
  targetWords: number;
  minAllowedWords: number;
  maxAllowedWords: number;
  bandStatus: 'within-band' | 'too-short' | 'too-long';
  strengths: string[];
  improvements: string[];
  modelPrecis?: string;
  evaluatedAt: string;
}

export interface Attempt {
  id: string;
  userId: string;
  studentName: string;
  question: string;
  marks: number;
  answer: string;
  wordCount: number;
  timeTakenSeconds: number;
  submittedAt: string;
  tag?: string; // custom tags (ESI, FM, English Writing Skills, Essay, Precis, etc.)
  wpm?: number;
  evaluation?: EvaluationResult;
  // Additive Precis Practice Metadata
  attemptType?: 'standard' | 'precis';
  passageTitle?: string;
  passageSource?: 'custom' | 'library';
  passageText?: string;
  passageWordCount?: number;
  precisTargetWords?: number;
  precisMinWords?: number;
  precisMaxWords?: number;
  copiedWordsCount?: number;
  copiedPercentage?: number;
  copiedPhrases?: string[];
  precisEvaluation?: PrecisEvaluation;
  evaluationPromptText?: string;
  // Daily Activity Guard additive metadata (counted=undefined treated as true for grandfathered attempts)
  counted?: boolean;
  integrityFlagged?: boolean;
  clientMeta?: any;
  // Test Series additive metadata
  testId?: string;
  courseId?: string;
  chapterId?: string;
  testType?: 'descriptive' | 'mcq';
  testTitle?: string;
}

export * from './types/testSeries';

export interface PrecisPassage {
  id: string;
  title: string;
  type: 'Passage' | 'Essay' | 'Editorial' | 'News Article';
  source?: string;
  author?: string;
  topic: 'Economy' | 'Banking & Finance' | 'Society' | 'Environment' | 'Technology' | 'Governance' | 'Other';
  difficulty: 'Easy' | 'Medium' | 'Hard';
  passageText: string;
  wordCount: number;
  suggestedPrecisWords: number;
  overridePrecisWords?: number;
  precisMinWords: number;
  precisMaxWords: number;
  keyPoints?: string[];
  modelPrecis?: string;
  tags?: string[];
  status: 'Draft' | 'Published';
  isFeatured?: boolean;
  createdAt: string;
  updatedAt?: string;
  hash?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  date: string;
  isImportant: boolean;
  tag?: string;
}

export interface SystemUpdate {
  id: string;
  version: string;
  date: string;
  title: string;
  description: string;
  type: 'feature' | 'security' | 'fix';
}

export interface RoadmapItem {
  id: string;
  title: string;
  description: string;
  status: 'upcoming' | 'planned' | 'in-progress' | 'completed';
  quarter: string;
  category: string;
}

export interface PresetQuestion {
  id: string;
  question: string;
  marks: 10 | 15;
  tag: string;
}

// ==========================================
// DAILY ACTIVITY GUARD TYPES (Additive)
// ==========================================

export interface UserActivity {
  userId: string;
  lastGenuineAnswerDate: string; // YYYY-MM-DD IST
  missedDays: number;
  activityStatus: 'ok' | 'blocked';
  blockedAt: string | null;
  blockCount: number;
  unblockedAt: string | null;
  integrityWarnings: number;
  integrityWarningUnacknowledged: boolean;
  pausedUntil?: string | null;
  adminNote?: string;
  todayCounted?: boolean;
  daysLeft?: number;
}

export interface IntegrityFlag {
  id: string;
  attemptId: string;
  userId: string;
  studentName?: string;
  reasonCodes: string[];
  computedWpm: number;
  words: number;
  elapsedSeconds: number;
  counters: Record<string, any>;
  createdAt: string;
  adminDecision: null | 'genuine' | 'dismissed';
}

export interface UnblockAppeal {
  id: string;
  userId: string;
  userName: string;
  answers: { question: string; answer: string }[];
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  decidedAt: string | null;
  decidedBy: string | null;
  adminMessage: string | null;
  snapshot: {
    daysMissed: number;
    blockCount: number;
    warnings: number;
    lastAttemptDate?: string;
  };
}

export interface ActivityEvent {
  id: string;
  eventType: 'warning_shown' | 'integrity_warning' | 'blocked' | 'appeal_submitted' | 'appeal_decided' | 'unblocked' | 'paused' | 'marked_genuine';
  userId: string;
  details?: any;
  timestamp: string;
}

export interface AppealQuestion {
  id: string;
  question: string;
  minWords?: number;
  maxWords?: number;
}

export interface ActivityStatusResponse {
  todayCounted: boolean;
  missedDays: number;
  daysLeft: number;
  blocked: boolean;
  blockedAt: string | null;
  pendingAppealStatus: 'none' | 'pending' | 'approved' | 'rejected';
  appealMessage?: string | null;
  integrityWarningUnacknowledged: boolean;
  integrityWarningCount: number;
  pausedUntil?: string | null;
  cooldownUntil?: string | null;
}

