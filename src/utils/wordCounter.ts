/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Single source-of-truth Word Counter for RBI Grade B Descriptive & Precis Practice.
 * Follows official IBPS / TCS iON examination counting criteria:
 * - Normalizes Unicode (NFC)
 * - Removes zero-width characters & control chars
 * - Splits on any whitespace
 * - Counts a token only if it contains at least one Unicode letter or digit (supports English, Hindi/Devanagari, etc.)
 * - Treats hyphenated and slashed compounds ("state-owned", "and/or", "pre-2026") as single words
 * - Numbers ("2026", "4.5", "100%") count as words
 * - Ignores standalone punctuation tokens (e.g. "-", "--", "•", "|")
 */
export function countWords(text: string): number {
  if (!text) return 0;

  // 1. Normalize Unicode and strip zero-width / invisible control characters
  const cleaned = text
    .normalize('NFC')
    .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, ' ')
    .trim();

  if (!cleaned) return 0;

  // 2. Split on whitespace sequences
  const rawTokens = cleaned.split(/\s+/);
  let count = 0;

  // Unicode letter or digit regex (\p{L} matches all alphabets including Latin and Devanagari)
  const letterOrDigitRegex = /[\p{L}\p{N}]/u;

  for (const token of rawTokens) {
    if (letterOrDigitRegex.test(token)) {
      count++;
    }
  }

  return count;
}

/**
 * Trims text at exactly the Nth word boundary without breaking words or altering leading content.
 */
export function trimToMaxWords(text: string, maxWords: number): string {
  if (!text || maxWords <= 0) return '';
  const cleaned = text.normalize('NFC');
  const tokens = cleaned.split(/(\s+)/); // preserves whitespace separators
  
  let countedWords = 0;
  let result = '';
  const letterOrDigitRegex = /[\p{L}\p{N}]/u;

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (letterOrDigitRegex.test(token)) {
      countedWords++;
      if (countedWords > maxWords) {
        break;
      }
    }
    result += token;
  }

  return result.trim();
}

/**
 * Cleans pasted web text by stripping HTML tags, scripts, collapsing extra blank lines,
 * and optionally removing obvious web clutter patterns.
 */
export function cleanPastedText(rawText: string): { cleaned: string; removedLinesCount: number } {
  if (!rawText) return { cleaned: '', removedLinesCount: 0 };

  // Strip script and style blocks if HTML was pasted
  let text = rawText
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<[^>]+>/g, '');

  const lines = text.split(/\r?\n/);
  const clutterRegex = /^(?:read\s+more|advertisement|share\s+this|subscribe|click\s+here|follow\s+us|sign\s+up|sponsored|comments?|related\s+articles?)\b/i;

  let removedCount = 0;
  const filteredLines: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (clutterRegex.test(trimmed)) {
      removedCount++;
      continue;
    }
    filteredLines.push(line);
  }

  // Collapse 3 or more consecutive blank lines down to 2
  const cleaned = filteredLines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return { cleaned, removedLinesCount: removedCount };
}

/**
 * Computes official RBI Grade B Phase II Précis Word Limits based on passage word count.
 * Formula:
 * - Target = round(passageWords * precisRatio)
 * - Clamped to precisMinWordsFloor (60) .. precisMaxWordsCap (200)
 * - Rounded to nearest 5
 * - Allowed Band = target - 10% to target + 10%
 */
export function calculatePrecisLimits(passageWords: number): {
  rawTarget: number;
  targetWords: number;
  minAllowedWords: number;
  maxAllowedWords: number;
  isPassageValid: boolean;
  statusHint: string;
} {
  if (passageWords < 150) {
    return {
      rawTarget: 0,
      targetWords: 0,
      minAllowedWords: 0,
      maxAllowedWords: 0,
      isPassageValid: false,
      statusHint: 'Add at least 150 words for a meaningful précis'
    };
  }

  if (passageWords > 2000) {
    return {
      rawTarget: 0,
      targetWords: 0,
      minAllowedWords: 0,
      maxAllowedWords: 0,
      isPassageValid: false,
      statusHint: `Passage exceeds maximum 2,000 words limit (Over by ${passageWords - 2000} words)`
    };
  }

  // 1/3 ratio
  const rawTarget = Math.round(passageWords / 3);
  // Clamped between 60 and 200
  const clamped = Math.max(60, Math.min(200, rawTarget));
  // Rounded to nearest 5
  const targetWords = Math.round(clamped / 5) * 5;

  // Allowed Band: ±10%
  const tolerance = Math.round(targetWords * 0.10);
  const minAllowedWords = targetWords - tolerance;
  const maxAllowedWords = targetWords + tolerance;

  let statusHint = 'Optimal practice length';
  if (passageWords < 350 || passageWords > 700) {
    statusHint = 'Real RBI exam passages are typically 350 to 700 words';
  }

  return {
    rawTarget,
    targetWords,
    minAllowedWords,
    maxAllowedWords,
    isPassageValid: true,
    statusHint
  };
}

/**
 * Normalized token for sequence comparison (lowercased, stripped of non-alphanumeric chars)
 */
function normalizeForMatching(text: string): { tokens: string[]; rawWords: string[] } {
  const words = text
    .normalize('NFC')
    .replace(/[\u200B-\u200D\uFEFF]/g, ' ')
    .trim()
    .split(/\s+/);

  const tokens: string[] = [];
  const rawWords: string[] = [];

  for (const w of words) {
    const cleaned = w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    if (cleaned) {
      tokens.push(cleaned);
      rawWords.push(w);
    }
  }

  return { tokens, rawWords };
}

/**
 * Lifted-Text Audit:
 * Detects any consecutive run of 6 or more words lifted verbatim from the passage.
 * Returns copied phrases, count of lifted words, and copied percentage.
 */
export function analyzeLiftedText(passageText: string, precisText: string): {
  copiedWordsCount: number;
  copiedPercentage: number;
  copiedPhrases: string[];
} {
  const pNorm = normalizeForMatching(passageText);
  const ansNorm = normalizeForMatching(precisText);

  if (pNorm.tokens.length < 6 || ansNorm.tokens.length < 6) {
    return { copiedWordsCount: 0, copiedPercentage: 0, copiedPhrases: [] };
  }

  // Build index map of n-grams (length 6) from passage
  const passageNGrams = new Set<string>();
  for (let i = 0; i <= pNorm.tokens.length - 6; i++) {
    passageNGrams.add(pNorm.tokens.slice(i, i + 6).join(' '));
  }

  const liftedIndices = new Set<number>();
  const copiedPhrases: string[] = [];

  let i = 0;
  while (i <= ansNorm.tokens.length - 6) {
    const gram = ansNorm.tokens.slice(i, i + 6).join(' ');
    if (passageNGrams.has(gram)) {
      // Found a match of at least 6 words! Extend to maximum run length
      let runLen = 6;
      while (i + runLen <= ansNorm.tokens.length) {
        const longerGram = ansNorm.tokens.slice(i, i + runLen).join(' ');
        // Check if longer gram exists in passage tokens
        const pJoined = pNorm.tokens.join(' ');
        if (pJoined.includes(longerGram)) {
          runLen++;
        } else {
          runLen--;
          break;
        }
      }

      // Mark words in this lifted run
      for (let k = 0; k < runLen; k++) {
        liftedIndices.add(i + k);
      }

      const phrase = ansNorm.rawWords.slice(i, i + runLen).join(' ');
      if (!copiedPhrases.includes(phrase)) {
        copiedPhrases.push(phrase);
      }

      i += runLen;
    } else {
      i++;
    }
  }

  const copiedWordsCount = liftedIndices.size;
  const totalPrecisWords = ansNorm.tokens.length;
  const copiedPercentage = totalPrecisWords > 0 
    ? Math.round((copiedWordsCount / totalPrecisWords) * 100) 
    : 0;

  return {
    copiedWordsCount,
    copiedPercentage,
    copiedPhrases
  };
}

/**
 * Detects first-person language & personal opinion markers in a précis.
 * Official RBI Rule: Précis must be in third person, indirect tone, with no subjective additions.
 */
export function detectFirstPersonAndOpinions(text: string): string[] {
  const detected: string[] = [];
  const lower = text.toLowerCase();

  const words = lower.match(/\b(i|we|my|our|me|us|myself|ourselves)\b/g);
  if (words) {
    for (const w of Array.from(new Set(words))) {
      detected.push(`First-person pronoun: "${w}"`);
    }
  }

  const opinionPhrases = [
    'in my opinion',
    'in my view',
    'i think',
    'i believe',
    'i feel',
    'we think',
    'we believe',
    'it seems to me',
    'personally speaking',
    'to my mind'
  ];

  for (const phrase of opinionPhrases) {
    if (lower.includes(phrase)) {
      detected.push(`Opinion marker: "${phrase}"`);
    }
  }

  return detected;
}

/**
 * Detects direct quotations (quotation marks) in précis text.
 * Official RBI Rule: Direct speech/quotations should be converted into indirect summary.
 */
export function detectDirectQuotes(text: string): boolean {
  return /["'“”‘’]/.test(text);
}

/**
 * Computes sentence count and average sentence length.
 */
export function analyzeSentenceStructure(text: string): { sentenceCount: number; avgSentenceWords: number } {
  if (!text.trim()) return { sentenceCount: 0, avgSentenceWords: 0 };
  const sentences = text.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 0);
  const totalWords = countWords(text);
  const sentenceCount = sentences.length;
  const avgSentenceWords = sentenceCount > 0 ? Math.round(totalWords / sentenceCount) : 0;
  return { sentenceCount, avgSentenceWords };
}
