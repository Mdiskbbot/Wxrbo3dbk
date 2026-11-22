/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AiEvalAccess,
  AiEvalConfig,
  AiEvalRef,
  AiEvaluation,
  AiEvalLog,
  MarkingSchemePreset,
  WordLimitBand
} from '../types/aiEval';

export const DEFAULT_PRESET_A: MarkingSchemePreset = {
  id: 'preset-a',
  name: 'Preset A - Examiner Framework (Default)',
  description: 'Official RBI Grade B & NABARD descriptive framework emphasizing content depth, articulation, and contemporary value-adds.',
  isDefault: true,
  criteria: [
    {
      id: 'content',
      name: 'Content & Articulation',
      description: 'Relevance, clarity of thought, analytical depth, subject mastery, and direct response to prompt.',
      weightPercent: 40,
      marks15: 6.0,
      marks10: 4.0
    },
    {
      id: 'structure',
      name: 'Answer Structure & Logical Flow',
      description: 'Distinct introduction, cohesive body paragraphs with subheadings, and forward-looking conclusion.',
      weightPercent: 20,
      marks15: 3.0,
      marks10: 2.0
    },
    {
      id: 'word_limit',
      name: 'Word-Limit Adherence',
      description: 'Strict adherence to examination length constraints (computed deterministically via percentage bands).',
      weightPercent: 15,
      marks15: 2.25,
      marks10: 1.5
    },
    {
      id: 'grammar',
      name: 'Grammar, Syntax & Professional Tone',
      description: 'Syntactical accuracy, standard academic vocabulary, paragraph transitions, and zero typos.',
      weightPercent: 15,
      marks15: 2.25,
      marks10: 1.5
    },
    {
      id: 'discretion',
      name: "Evaluator's Discretion & Value Adds",
      description: 'Contemporary linkages, RBI/NABARD committee mentions, budget/economic survey data, and innovative articulation.',
      weightPercent: 10,
      marks15: 1.5,
      marks10: 1.0
    }
  ]
};

export const DEFAULT_PRESET_B: MarkingSchemePreset = {
  id: 'preset-b',
  name: 'Preset B - Four-Criterion Model',
  description: 'Streamlined four-pillar evaluation model for fast sectional scoring.',
  isDefault: false,
  criteria: [
    {
      id: 'content',
      name: 'Content & Relevance',
      description: 'Coverage of main question aspects and factual accuracy.',
      weightPercent: 33.33,
      marks15: 5.0,
      marks10: 3.5
    },
    {
      id: 'structure',
      name: 'Structure & Flow',
      description: 'Logical flow, subheadings, and coherence.',
      weightPercent: 26.67,
      marks15: 4.0,
      marks10: 2.5
    },
    {
      id: 'language',
      name: 'Language & Grammar',
      description: 'Spelling, grammar, and appropriate formal expression.',
      weightPercent: 13.33,
      marks15: 2.0,
      marks10: 1.5
    },
    {
      id: 'presentation',
      name: 'Presentation & Word Limit',
      description: 'Neatness of points and adherence to target word limits.',
      weightPercent: 26.67,
      marks15: 4.0,
      marks10: 2.5
    }
  ]
};

export const DEFAULT_WORD_LIMIT_BANDS: WordLimitBand[] = [
  { minRatio: 0.95, maxRatio: 1.05, scorePercent: 100, label: 'Optimal Range (95% - 105%)' },
  { minRatio: 0.85, maxRatio: 0.95, scorePercent: 85, label: 'Slightly Under (85% - 95%)' },
  { minRatio: 1.05, maxRatio: 1.10, scorePercent: 85, label: 'Slightly Over (105% - 110%)' },
  { minRatio: 0.75, maxRatio: 0.85, scorePercent: 70, label: 'Moderate Deficit (75% - 85%)' },
  { minRatio: 1.10, maxRatio: 1.20, scorePercent: 60, label: 'Moderate Excess (110% - 120%)' },
  { minRatio: 0.60, maxRatio: 0.75, scorePercent: 50, label: 'Deficient (60% - 75%)' },
  { minRatio: 0.40, maxRatio: 0.60, scorePercent: 30, label: 'Severely Under (40% - 60%)' },
  { minRatio: 1.20, maxRatio: 99.0, scorePercent: 30, label: 'Severely Over (>120%)' },
  { minRatio: 0.00, maxRatio: 0.40, scorePercent: 10, label: 'Negligible Length (<40%)' }
];

export const DEFAULT_ADMIN_INSTRUCTIONS = `You are a Senior Chief Examiner for the Reserve Bank of India (RBI) Grade B Phase II Examination (Economic and Social Issues - ESI, and Finance & Management - FM).
Your task is to conduct an authoritative, rigorous, and constructive evaluation of the candidate's descriptive answer script.

Grading Standards:
1. Strict adherence to RBI Grade B Phase II examination standards. The median score is 50-55%. Outstanding answers (>=70%) must exhibit deep conceptual clarity, relevant RBI/SEBI circulars, Economic Survey citations, union budget metrics, and balanced policy recommendations.
2. Answers that are purely generic or lack concrete Indian financial/macroeconomic context must not receive high content marks.
3. Word-limit score is deterministically audited and provided to you; reflect this in your overall feedback.
4. Quote verbatim text from the answer when highlighting factual inaccuracies, repetitive phrasing, or grammatical lapses. NEVER fabricate or misquote what the candidate wrote.
5. Provide actionable, high-yield value-adds: specific committees (e.g., Urjit Patel, Narasimham, Kamath), regulatory reports, or current indices that would elevate this answer to a selection-grade submission.`;

export function getDefaultConfig(): AiEvalConfig {
  const now = new Date().toISOString();
  return {
    id: 'default',
    masterEnabled: false,
    modelName: 'gemini-3.8-flash',
    strictness: 'standard',
    activeSchemePresetId: 'preset-a',
    schemePresets: [DEFAULT_PRESET_A, DEFAULT_PRESET_B],
    wordLimitBands: DEFAULT_WORD_LIMIT_BANDS,
    adminInstructions: DEFAULT_ADMIN_INSTRUCTIONS,
    adminInstructionsVersion: 1,
    instructionHistory: [
      {
        version: 1,
        text: DEFAULT_ADMIN_INSTRUCTIONS,
        updatedAt: now,
        updatedBy: 'system'
      }
    ],
    minWordsToEvaluate: 50,
    maxWordsToEvaluate: 1200,
    maxEvaluationsPerUserPerDay: 3,
    monthlyGlobalCap: 500,
    includeModelOutline: true,
    includeAnswerInPdf: true,
    webFactCheck: false,
    allowAllApprovedStudents: false,
    allowReEvaluation: false,
    updatedAt: now,
    updatedBy: 'system'
  };
}

/**
 * Returns current IST YYYY-MM-01 string for monthly reset.
 */
export function getCurrentISTPeriod(): string {
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const istDate = new Date(utc + 5.5 * 3600000);
  const year = istDate.getFullYear();
  const month = String(istDate.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}-01`;
}

/**
 * Deterministically compute word limit criterion marks from usage ratio and bands.
 */
export function computeWordLimitScore(
  wordsWritten: number,
  wordLimit: number,
  maxMarksForCriterion: number,
  bands: WordLimitBand[]
): { awardedMarks: number; scorePercent: number; bandLabel: string; ratioPercent: number } {
  if (wordLimit <= 0) {
    return {
      awardedMarks: maxMarksForCriterion,
      scorePercent: 100,
      bandLabel: 'No Limit Specified',
      ratioPercent: 100
    };
  }

  const ratio = wordsWritten / wordLimit;
  const ratioPercent = Math.round(ratio * 100);

  // Find matching band
  let matched = bands.find(b => ratio >= b.minRatio && ratio <= b.maxRatio);
  if (!matched) {
    if (ratio > 1.20) {
      matched = bands.find(b => b.minRatio >= 1.20) || {
        minRatio: 1.2,
        maxRatio: 99,
        scorePercent: 30,
        label: 'Severely Over (>120%)'
      };
    } else {
      matched = bands.find(b => b.scorePercent === 10) || {
        minRatio: 0,
        maxRatio: 0.4,
        scorePercent: 10,
        label: 'Under Length'
      };
    }
  }

  const rawMarks = (matched.scorePercent / 100) * maxMarksForCriterion;
  // Round to nearest 0.25
  const awardedMarks = Math.min(maxMarksForCriterion, Math.max(0, Math.round(rawMarks * 4) / 4));

  return {
    awardedMarks,
    scorePercent: matched.scorePercent,
    bandLabel: matched.label,
    ratioPercent
  };
}
