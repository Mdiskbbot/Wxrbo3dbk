/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface AiEvalAccess {
  userId: string;
  allowed: boolean;
  monthlyQuota: number;
  usedThisPeriod: number;
  periodStart: string; // YYYY-MM-01
  grantedBy: string;
  grantedAt: string;
  expiresAt?: string;
  note?: string;
}

export interface MarkingCriterion {
  id: string;
  name: string;
  description: string;
  weightPercent: number; // e.g. 40 for 40%
  // Optional preset-specific marks breakdown for 10 and 15
  marks15?: number;
  marks10?: number;
}

export interface MarkingSchemePreset {
  id: string;
  name: string;
  description: string;
  isDefault?: boolean;
  criteria: MarkingCriterion[];
}

export interface WordLimitBand {
  minRatio: number; // e.g. 0.95
  maxRatio: number; // e.g. 1.05
  scorePercent: number; // e.g. 100 for 100%
  label: string;
}

export interface AiEvalConfig {
  id: string;
  masterEnabled: boolean;
  modelName: string;
  strictness: 'lenient' | 'standard' | 'strict';
  activeSchemePresetId: string;
  schemePresets: MarkingSchemePreset[];
  wordLimitBands: WordLimitBand[];
  adminInstructions: string;
  adminInstructionsVersion: number;
  instructionHistory: {
    version: number;
    text: string;
    updatedAt: string;
    updatedBy: string;
  }[];
  minWordsToEvaluate: number;
  maxWordsToEvaluate: number;
  maxEvaluationsPerUserPerDay: number;
  monthlyGlobalCap?: number;
  includeModelOutline: boolean;
  includeAnswerInPdf: boolean;
  webFactCheck: boolean;
  allowAllApprovedStudents: boolean;
  allowReEvaluation: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface AiEvalRef {
  id: string;
  title: string;
  kind: 'marking_framework' | 'fact_sheet' | 'model_answers' | 'examiner_notes';
  paperTags: string[]; // ESI, FM, ARD, English, General
  topicTags: string[];
  sourceFileName?: string;
  extractedText: string;
  charCount: number;
  enabled: boolean;
  uploadedBy: string;
  createdAt: string;
}

export interface CriteriaScore {
  criterionId: string;
  name: string;
  maxMarks: number;
  awardedMarks: number;
  remarks: string;
}

export interface FactAuditItem {
  claim: string;
  quoteFromAnswer: string;
  isAccurate: boolean;
  correctionOrNote: string;
}

export interface LanguageAuditItem {
  originalText: string;
  suggestedCorrection: string;
  type: 'grammar' | 'spelling' | 'phrasing';
  explanation: string;
}

export interface QuestionCoverage {
  answeredParts: string[];
  missedParts: string[];
}

export interface AiEvalResult {
  totalAwarded: number;
  maxMarks: number;
  percentage: number;
  gradeBand: 'Outstanding (>=80%)' | 'Strong (65-79%)' | 'Average (50-64%)' | 'Below Average (35-49%)' | 'Needs Serious Rework (<35%)';
  criteriaScores: CriteriaScore[];
  wordLimitAudit: {
    wordsWritten: number;
    wordLimit: number;
    ratioPercent: number;
    awardedMarks: number;
    maxMarks: number;
    bandLabel: string;
  };
  overallRemarks: string;
  questionCoverage: QuestionCoverage;
  factAudit: FactAuditItem[];
  languageAudit: LanguageAuditItem[];
  missedValueAdds: string[];
  modelOutline?: string;
  topStrengths: string[];
  topImprovements: string[];
  evaluatorTitle: string;
  strictness: string;
  schemePresetName: string;
}

export interface AiEvaluation {
  id: string;
  userId: string;
  studentName?: string;
  attemptId: string;
  question: string;
  marks: 10 | 15;
  tag: string;
  wordCount: number;
  status: 'queued' | 'running' | 'done' | 'failed';
  errorCode?: string;
  errorMessage?: string;
  configSnapshot: {
    schemePresetId: string;
    schemePresetName: string;
    adminInstructionsVersion: number;
    modelName: string;
    strictness: string;
  };
  scores?: {
    totalAwarded: number;
    maxMarks: number;
    percentage: number;
    gradeBand: string;
  };
  resultJson?: AiEvalResult;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
  };
  createdAt: string;
  completedAt?: string;
}

export interface AiEvalLog {
  id: string;
  action: 'access_granted' | 'access_revoked' | 'config_updated' | 'ref_added' | 'ref_deleted' | 'eval_started' | 'eval_completed' | 'eval_failed' | 'bulk_access_updated';
  userId?: string;
  adminId?: string;
  attemptId?: string;
  details: string;
  timestamp: string;
}
