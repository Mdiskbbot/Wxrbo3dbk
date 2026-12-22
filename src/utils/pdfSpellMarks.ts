/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
/// <reference types="vite/client" />

import type { jsPDF } from 'jspdf';

/**
 * Master toggle for highlighting misspelt words in exported Answer PDFs.
 * Setting this to false produces a PDF identical to the baseline export.
 */
export const HIGHLIGHT_MISSPELLINGS = true;

/**
 * Maximum time (ms) to wait for lazy dictionary loading on download
 * before gracefully falling back to plain PDF generation.
 */
const DICTIONARY_LOAD_TIMEOUT_MS = 2000;

/**
 * Built-in editable allowlist of Indian, RBI, NABARD, banking, finance,
 * agriculture, economy, and government scheme terms.
 */
export const SPELL_ALLOWLIST: string[] = [
  // Government schemes, missions & national initiatives
  'atmanirbhar', 'aatmanirbhar', 'viksit', 'bharat', 'yojana', 'sarovar', 'kisan',
  'panchayat', 'panchayati', 'gram', 'gramin', 'samriddhi', 'suraksha', 'swachh',
  'ujjwala', 'ayushman', 'fasal', 'bima', 'mandi', 'krishi', 'jeevan', 'awas',
  'kaushal', 'vikas', 'mudra', 'standup', 'sukanya', 'garib', 'kalyan', 'jan',
  'dhan', 'jal', 'shakti', 'amrit', 'atal', 'bhujal', 'poshan', 'parivartan',
  'sampada', 'kudumbashree', 'mahila', 'niti', 'aayog', 'lokpal', 'aadhaar',
  'digilocker', 'bhashini', 'pariksha', 'pradhan', 'mantri', 'rashtriya',
  'mukhyamantri', 'gatishakti', 'sagarmala', 'bharatmala', 'udyam', 'ondc',
  'ocen', 'svanidhi', 'vishwakarma', 'lakhpati', 'didi', 'udan', 'samarth',
  'swavlamban', 'deendayal', 'antyodaya', 'pmkisan', 'mgnrega', 'mnrega', 'pmay',
  'pmjdy', 'pmjjby', 'pmsby', 'pmmsy', 'fidf', 'kcc', 'enam', 'apmc', 'fpo',
  'fpos', 'shg', 'shgs', 'pacs', 'nrlm', 'nulm', 'rupay', 'bhim', 'fastag',
  'bharatbillpay',

  // Indian geography & proper words commonly starting sentences
  'india', 'jammu', 'kashmir', 'ladakh', 'delhi', 'mumbai', 'bengaluru',
  'chennai', 'kolkata', 'hyderabad', 'gujarat', 'maharashtra', 'karnataka',
  'rajasthan', 'punjab', 'haryana', 'kerala', 'tamil', 'nadu', 'bihar',
  'odisha', 'assam', 'jharkhand', 'chhattisgarh', 'uttarakhand', 'telangana',

  // Indian currency & units
  'crore', 'crores', 'lakh', 'lakhs', 'rupee', 'rupees', 'paisa', 'paise',

  // RBI, banking, regulation & financial sector terms
  'rbi', 'nabard', 'sidbi', 'exim', 'sebi', 'irdai', 'pfrda', 'nhb', 'npa',
  'npas', 'gnpa', 'nnpa', 'msme', 'msmes', 'nbfc', 'nbfcs', 'cibil', 'crar',
  'basel', 'sarfaesi', 'fema', 'pmla', 'ibc', 'nclt', 'nclat', 'repo', 'slr',
  'crr', 'laf', 'msf', 'sdf', 'omo', 'mpc', 'cbdc', 'ecbdc', 'upi', 'imps',
  'neft', 'rtgs', 'nach', 'bbps', 'aeps', 'kyc', 'aml', 'cft', 'lcr', 'nsfr',
  'wma', 'gsec', 'gsecs', 'tbills', 'sdl', 'sdls', 'seigniorage', 'forbearance',
  'slippage', 'slippages', 'evergreening', 'provisioning', 'recapitalisation',
  'recapitalization', 'undercapitalised', 'undercapitalized', 'overleveraged',
  'deleveraging', 'macroprudential', 'microprudential', 'countercyclical',
  'procyclical', 'unbanked', 'underbanked', 'interoperable', 'interoperability',
  'sandbox', 'sandboxing', 'redressal', 'ombudsman', 'intraday', 'haircut',
  'writeoff', 'moratorium',

  // Fintech, digital & emerging tech
  'fintech', 'fintechs', 'regtech', 'suptech', 'insurtech', 'wealthtech',
  'agritech', 'edtech', 'blockchain', 'crypto', 'tokenisation', 'tokenization',
  'digitisation', 'digitization', 'digitalisation', 'digitalization',
  'platformisation', 'platformization', 'startup', 'startups', 'unicorn',
  'unicorns', 'erupi',

  // Macroeconomics, fiscal & trade
  'gdp', 'gnp', 'gva', 'cpi', 'wpi', 'iip', 'fdi', 'fii', 'fpi', 'ecb', 'bop',
  'cad', 'forex', 'reer', 'neer', 'gst', 'gstn', 'cgst', 'sgst', 'igst', 'frbm',
  'capex', 'revex', 'gfcf', 'icor', 'disinflation', 'stagflation', 'reflation',
  'deflationary', 'inflationary', 'hyperinflation', 'monetisation', 'monetization',
  'demonetisation', 'demonetization', 'remonetisation', 'remonetization',
  'securitisation', 'securitization', 'financialisation', 'financialization',
  'formalisation', 'formalization', 'liberalisation', 'liberalization',
  'privatisation', 'privatization', 'globalisation', 'globalization',
  'decarbonisation', 'decarbonization', 'indigenisation', 'indigenization',
  'disinvestment', 'offbudget', 'subvention', 'remittance', 'remittances',
  'subnational', 'subsovereign', 'plurilateral', 'geoeconomic', 'geoeconomics',
  'reshoring', 'friendshoring', 'nearshoring', 'derisking', 'upskilling',
  'reskilling', 'periurban', 'semiurban', 'sdg', 'sdgs', 'esg', 'ndc', 'ndcs',
  'cbam', 'netzero', 'greenfield', 'brownfield', 'rebalancing', 'recalibration',
  'benchmarking',

  // Agriculture, rural development & sustainability
  'agri', 'agro', 'agribusiness', 'agroecological', 'kharif', 'rabi', 'zaid',
  'msp', 'millet', 'millets', 'foodgrain', 'foodgrains', 'oilseed', 'oilseeds',
  'rainfed', 'dryland', 'nonfarm', 'offfarm', 'subsector', 'subsectors',
  'smallholder', 'smallholders', 'microenterprise', 'microenterprises',
  'neobank', 'neobanks', 'microfinance', 'microloan', 'microcredit',
  'microinsurance', 'watershed', 'aquaculture', 'mariculture', 'pisciculture',
  'sericulture', 'apiculture', 'horticulture', 'horticultural', 'floriculture',
  'agroforestry', 'permaculture', 'dairying', 'jeevamrit', 'beejamrit',
  'ghanjeevamrit', 'vermicompost', 'biofertiliser', 'biofertilisers',
  'biofertilizer', 'biofertilizers', 'micronutrient', 'micronutrients',
  'fertigation', 'postharvest', 'coldchain', 'biofuel', 'biofuels',
  'neemcoated', 'soilhealth', 'evapotranspiration'
];

/**
 * Valid combining prefixes allowed when checking hyphenated parts
 * (e.g., socio-economic, pre-existing, agro-climatic, multi-pronged).
 */
const HYPHEN_PREFIX_ALLOWLIST = new Set<string>([
  'agro', 'agri', 'anti', 'auto', 'bio', 'co', 'counter', 'cross', 'cyber',
  'de', 'digi', 'eco', 'euro', 'ex', 'extra', 'fin', 'geo', 'giga', 'hydro',
  'hyper', 'infra', 'inter', 'intra', 'kilo', 'macro', 'mega', 'meta',
  'micro', 'mid', 'mini', 'mono', 'multi', 'neo', 'non', 'omni', 'over',
  'pan', 'para', 'peri', 'poly', 'post', 'pre', 'pro', 'proto', 'pseudo',
  'quasi', 're', 'retro', 'self', 'semi', 'socio', 'sub', 'super', 'supra',
  'techno', 'tele', 'trans', 'tri', 'ultra', 'un', 'under', 'uni', 'vice'
]);

const NON_SENTENCE_END_ABBREVS = new Set<string>([
  'rs.', 'dr.', 'mr.', 'mrs.', 'ms.', 'prof.', 'st.', 'no.', 'nos.', 'vs.',
  'fig.', 'vol.', 'art.', 'sec.', 'approx.', 'e.g.', 'i.e.', 'viz.', 'etc.',
  'jan.', 'feb.', 'mar.', 'apr.', 'jun.', 'jul.', 'aug.', 'sep.', 'sept.',
  'oct.', 'nov.', 'dec.'
]);

const LOWERCASE_ROMAN_NUMERALS = new Set<string>([
  'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x',
  'xi', 'xii', 'xiii', 'xiv', 'xv', 'xvi', 'xvii', 'xviii', 'xix', 'xx'
]);

const UPPERCASE_ROMAN_REGEX = /^M{0,4}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;

export interface SpellCheckerInstance {
  correct(word: string): boolean;
}

export interface PdfSpellChecker {
  isWordCorrect(word: string, options?: { isHyphenPart?: boolean }): boolean;
}

export interface PdfSpellContext {
  checker: PdfSpellChecker | null;
  atSentenceStart: boolean;
  skipNextLeadingSplit: boolean;
}

interface MisspellSpan {
  start: number;
  end: number;
}

const allowlistSet = new Set<string>(SPELL_ALLOWLIST.map((w) => w.toLowerCase()));

let cachedChecker: PdfSpellChecker | null = null;
let loadingPromise: Promise<PdfSpellChecker | null> | null = null;

function createCheckerFromDictionaries(
  usDict: SpellCheckerInstance,
  gbDict: SpellCheckerInstance
): PdfSpellChecker {
  const dictHasWord = (candidate: string): boolean => {
    if (!candidate) return true;
    if (usDict.correct(candidate) || gbDict.correct(candidate)) return true;

    const lower = candidate.toLowerCase();
    if (lower !== candidate && (usDict.correct(lower) || gbDict.correct(lower))) {
      return true;
    }

    // Check ASCII-folded form for Latin diacritics like précis, résumé, café, naïve
    const folded = candidate.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (folded !== candidate) {
      if (usDict.correct(folded) || gbDict.correct(folded)) return true;
      const foldedLower = folded.toLowerCase();
      if (usDict.correct(foldedLower) || gbDict.correct(foldedLower)) return true;
    }

    return false;
  };

  return {
    isWordCorrect(word: string, options?: { isHyphenPart?: boolean }): boolean {
      const normalized = word.replace(/[\u2018\u2019]/g, "'");
      const lower = normalized.toLowerCase();

      if (allowlistSet.has(lower)) return true;
      if (options?.isHyphenPart && HYPHEN_PREFIX_ALLOWLIST.has(lower)) return true;

      if (dictHasWord(normalized)) return true;

      // Handle possessives like India's, Yojana's, farmer's, or acronyms like RBI's
      if (lower.endsWith("'s") && normalized.length > 2) {
        const stem = normalized.slice(0, -2);
        const stemLower = stem.toLowerCase();
        if (
          /^[A-Z]{2,}$/.test(stem) ||
          allowlistSet.has(stemLower) ||
          dictHasWord(stem)
        ) {
          return true;
        }
      }

      return false;
    }
  };
}

/**
 * Lazily loads nspell + US & UK English dictionaries on first PDF download
 * and caches the instance in memory. Never throws; returns null on timeout/error.
 */
export async function loadPdfSpellChecker(
  timeoutMs: number = DICTIONARY_LOAD_TIMEOUT_MS
): Promise<PdfSpellChecker | null> {
  if (!HIGHLIGHT_MISSPELLINGS) return null;
  if (cachedChecker) return cachedChecker;

  if (!loadingPromise) {
    loadingPromise = (async () => {
      try {
        const [
          nspellMod,
          enAffMod,
          enDicMod,
          gbAffMod,
          gbDicMod
        ] = await Promise.all([
          import('nspell'),
          import('../../node_modules/dictionary-en/index.aff?raw'),
          import('../../node_modules/dictionary-en/index.dic?raw'),
          import('../../node_modules/dictionary-en-gb/index.aff?raw'),
          import('../../node_modules/dictionary-en-gb/index.dic?raw')
        ]);

        const nspellFactory: any = (nspellMod as any).default || nspellMod;
        const enAff: string = (enAffMod as any).default ?? enAffMod;
        const enDic: string = (enDicMod as any).default ?? enDicMod;
        const gbAff: string = (gbAffMod as any).default ?? gbAffMod;
        const gbDic: string = (gbDicMod as any).default ?? gbDicMod;

        const usDict: SpellCheckerInstance = nspellFactory(enAff, enDic);
        const gbDict: SpellCheckerInstance = nspellFactory(gbAff, gbDic);

        cachedChecker = createCheckerFromDictionaries(usDict, gbDict);
        return cachedChecker;
      } catch (err) {
        console.warn('Spell-check dictionary failed to load, continuing without underlines:', err);
        loadingPromise = null;
        return null;
      }
    })();
  }

  try {
    let timerId: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<null>((resolve) => {
      timerId = setTimeout(() => resolve(null), timeoutMs);
    });
    const result = await Promise.race([loadingPromise, timeoutPromise]);
    if (timerId !== undefined) clearTimeout(timerId);
    return result;
  } catch {
    return null;
  }
}

/**
 * Exposed for Node/unit tests where raw aff/dic strings are loaded directly.
 */
export function createSpellCheckerForTest(
  usDict: SpellCheckerInstance,
  gbDict: SpellCheckerInstance
): PdfSpellChecker {
  return createCheckerFromDictionaries(usDict, gbDict);
}

export function createPdfSpellContext(checker: PdfSpellChecker | null): PdfSpellContext {
  return {
    checker,
    atSentenceStart: true,
    skipNextLeadingSplit: false
  };
}

export function resetSpellContextParagraph(ctx?: PdfSpellContext | null): void {
  if (!ctx) return;
  ctx.atSentenceStart = true;
  ctx.skipNextLeadingSplit = false;
}

function normalizeSmartPunctuationSameLength(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"');
}

function isUrlOrEmailOrHandle(runNorm: string): boolean {
  const core = runNorm.replace(/^[\s"'([{<]+|[\s"')\]}>.,;:!?]+$/g, '');
  if (!core) return true;
  if (/^https?:\/\//i.test(core)) return true;
  if (/^www\./i.test(core)) return true;
  if (/\S+@\S+\.\S+/.test(core)) return true;
  if (core.startsWith('#') || core.startsWith('@')) return true;
  if (/^[a-z0-9-]+\.(com|org|in|net|gov|edu|io|co|uk|dev|app|info|biz)\b/i.test(core)) {
    return true;
  }
  return false;
}

function shouldSkipEntireRun(runNorm: string): boolean {
  if (!runNorm) return true;

  // Skip tokens containing digits, currency symbols, or percent signs
  if (/[\d₹$€£¥%]/.test(runNorm)) return true;

  // Skip tokens containing non-Latin scripts (Devanagari, etc.)
  if (/[^\u0000-\u024F\u2000-\u206F]/.test(runNorm)) return true;

  // Skip URLs, emails, hashtags, handles
  if (isUrlOrEmailOrHandle(runNorm)) return true;

  // Skip dotted initialisms like U.S., U.K., e.g., i.e., a.m., p.m.
  const trimmed = runNorm.replace(/^["'([{<]+|["')\]}>,;:!?]+$/g, '');
  if (/^(?:[A-Za-z]\.){2,}$/.test(trimmed)) return true;

  return false;
}

function shouldSkipWordToken(
  token: string,
  atSentenceStart: boolean
): boolean {
  if (!token) return true;

  // Strip internal apostrophe check for single-letter tokens
  const lettersOnly = token.replace(/'/g, '');
  if (lettersOnly.length <= 1) return true;

  // Skip ALL-CAPS tokens of 2+ letters (RBI, NABARD, PMMSY) and their plurals (MSMEs, NPAs)
  if (/^[A-Z]{2,}s?$/.test(lettersOnly)) return true;

  // Skip Roman numerals
  if (UPPERCASE_ROMAN_REGEX.test(lettersOnly) || LOWERCASE_ROMAN_NUMERALS.has(lettersOnly)) {
    return true;
  }

  // Skip words starting with a capital letter when NOT at the start of a sentence (proper nouns)
  const firstChar = token.charAt(0);
  const startsWithUpper = firstChar !== firstChar.toLowerCase() && firstChar === firstChar.toUpperCase();
  if (startsWithUpper && !atSentenceStart) {
    return true;
  }

  return false;
}

function checkRunEndsSentence(runNorm: string): { endsSentence: boolean; keepStartIfBullet: boolean } {
  // Pure list markers / bullets keep sentence start true for the following word
  if (
    /^[-–—*•]+$/.test(runNorm) ||
    /^\d+[.)]$/.test(runNorm) ||
    /^\([a-zA-Z0-9ivxIVX]+\)$/.test(runNorm) ||
    /^[a-zA-Z][.)]$/.test(runNorm)
  ) {
    return { endsSentence: false, keepStartIfBullet: true };
  }

  const strippedRight = runNorm.replace(/["')\]}>]+$/g, '');
  if (!strippedRight) return { endsSentence: false, keepStartIfBullet: false };

  const lastChar = strippedRight.charAt(strippedRight.length - 1);
  if (lastChar === '!' || lastChar === '?' || lastChar === ':') {
    return { endsSentence: true, keepStartIfBullet: false };
  }

  if (lastChar === '.') {
    const lowerClean = strippedRight.replace(/^["'([{<]+/g, '').toLowerCase();
    if (NON_SENTENCE_END_ABBREVS.has(lowerClean)) {
      return { endsSentence: false, keepStartIfBullet: false };
    }
    return { endsSentence: true, keepStartIfBullet: false };
  }

  return { endsSentence: false, keepStartIfBullet: false };
}

/**
 * Finds misspelt word character spans [start, end) within a single line of text,
 * updating the sentence/wrapping context across lines.
 */
export function findMisspellSpansOnLine(
  lineText: string,
  ctx: PdfSpellContext,
  nextLineText?: string
): MisspellSpan[] {
  if (!HIGHLIGHT_MISSPELLINGS || !ctx.checker || !lineText) {
    if (ctx) ctx.skipNextLeadingSplit = false;
    return [];
  }

  const normLine = normalizeSmartPunctuationSameLength(lineText);
  const spans: MisspellSpan[] = [];
  const runRegex = /\S+/g;
  let runMatch: RegExpExecArray | null;

  const nextStartsWithNonSpace =
    typeof nextLineText === 'string' && nextLineText.length > 0 && !/^\s/.test(nextLineText);

  while ((runMatch = runRegex.exec(normLine)) !== null) {
    const runStart = runMatch.index;
    const runText = runMatch[0];
    const runEnd = runStart + runText.length;

    // Skip fragment at start of line if previous line wrapped mid-word
    if (ctx.skipNextLeadingSplit && runStart === 0) {
      ctx.skipNextLeadingSplit = false;
      const status = checkRunEndsSentence(runText);
      ctx.atSentenceStart = status.endsSentence || status.keepStartIfBullet;
      continue;
    }
    ctx.skipNextLeadingSplit = false;

    // Skip fragment at end of line if this unbroken token continues on nextLine
    if (nextStartsWithNonSpace && runEnd === normLine.length) {
      ctx.skipNextLeadingSplit = true;
      ctx.atSentenceStart = false;
      continue;
    }

    const sentenceInfo = checkRunEndsSentence(runText);
    if (sentenceInfo.keepStartIfBullet) {
      ctx.atSentenceStart = true;
      continue;
    }

    if (shouldSkipEntireRun(runText)) {
      ctx.atSentenceStart = sentenceInfo.endsSentence;
      continue;
    }

    // Check hyphenated compound as a joined word first (e.g. co-operative -> cooperative)
    // If joined word is valid, we skip checking pieces to reduce false positives.
    const wordRegex = /[A-Za-z\u00C0-\u024F]+(?:'[A-Za-z\u00C0-\u024F]+)*/g;
    const extractedWords: Array<{ text: string; start: number; end: number }> = [];
    let wMatch: RegExpExecArray | null;
    while ((wMatch = wordRegex.exec(runText)) !== null) {
      extractedWords.push({
        text: wMatch[0],
        start: runStart + wMatch.index,
        end: runStart + wMatch.index + wMatch[0].length
      });
    }

    if (extractedWords.length === 0) {
      ctx.atSentenceStart = sentenceInfo.endsSentence;
      continue;
    }

    // If run contains hyphenated parts (e.g. state-owned, agro-climatic) and joined form is valid, skip
    let skipBecauseJoinedCompoundValid = false;
    if (extractedWords.length > 1 && /^[A-Za-z\u00C0-\u024F'-]+$/.test(runText.replace(/^["'([{<]+|["')\]}>.,;:!?]+$/g, ''))) {
      const joined = extractedWords.map((w) => w.text).join('');
      if (ctx.checker.isWordCorrect(joined)) {
        skipBecauseJoinedCompoundValid = true;
      }
    }

    if (!skipBecauseJoinedCompoundValid) {
      const isCompoundRun = extractedWords.length > 1;
      for (let i = 0; i < extractedWords.length; i++) {
        const seg = extractedWords[i];
        const segAtSentenceStart = i === 0 ? ctx.atSentenceStart : false;

        if (shouldSkipWordToken(seg.text, segAtSentenceStart)) {
          continue;
        }

        const isCorrect = ctx.checker.isWordCorrect(seg.text, { isHyphenPart: isCompoundRun });
        if (!isCorrect) {
          spans.push({ start: seg.start, end: seg.end });
        }
      }
    }

    ctx.atSentenceStart = sentenceInfo.endsSentence;
  }

  return spans;
}

/**
 * Draws thin solid red underlines (#D92D20) beneath misspelt words on a single
 * left-aligned jsPDF answer line immediately after doc.text(line, x, y).
 * Preserves graphics state (draw color, line width, dash pattern) completely.
 */
export function drawMisspellUnderlines(
  doc: jsPDF,
  lineText: string,
  x: number,
  y: number,
  ctx?: PdfSpellContext | null,
  nextLineText?: string
): void {
  try {
    if (!HIGHLIGHT_MISSPELLINGS || !ctx || !ctx.checker || !lineText) return;

    const spans = findMisspellSpansOnLine(lineText, ctx, nextLineText);
    if (spans.length === 0) return;

    const hasSaveRestore =
      typeof (doc as any).saveGraphicsState === 'function' &&
      typeof (doc as any).restoreGraphicsState === 'function';

    if (hasSaveRestore) {
      (doc as any).saveGraphicsState();
    }

    doc.setDrawColor(217, 45, 32); // #D92D20
    doc.setLineWidth(0.6);
    if (typeof (doc as any).setLineDashPattern === 'function') {
      (doc as any).setLineDashPattern([], 0);
    }

    const underlineY = y + 1.35;

    for (const span of spans) {
      const prefix = lineText.slice(0, span.start);
      const wordSlice = lineText.slice(span.start, span.end);
      const wordWidth = doc.getTextWidth(wordSlice);
      if (wordWidth <= 0) continue;

      const xStart = x + doc.getTextWidth(prefix);
      doc.line(xStart, underlineY, xStart + wordWidth, underlineY);
    }

    if (hasSaveRestore) {
      (doc as any).restoreGraphicsState();
    } else {
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.5);
    }
  } catch {
    // Failsafe: never interrupt or fail PDF generation
  }
}
