/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { jsPDF } from 'jspdf';
import { Attempt } from '../types';
import { getPrecisPassages } from './storage';
import { INITIAL_PRESET_PASSAGES } from '../config/precisConfig';
import { countWords } from './wordCounter';
import {
  HIGHLIGHT_MISSPELLINGS,
  loadPdfSpellChecker,
  createPdfSpellContext,
  resetSpellContextParagraph,
  drawMisspellUnderlines,
  PdfSpellChecker
} from './pdfSpellMarks';

/**
 * Normalizes special unicode characters (smart quotes, dashes, ellipsis, rupee sign)
 * so standard 14 jsPDF fonts render cleanly without glyph corruption.
 */
function cleanPdfText(text: string): string {
  if (!text) return '';
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014/g, ' -- ')
    .replace(/\u2013/g, ' - ')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/₹/g, 'Rs. ');
}

/**
 * Configuration for the PDF footer credit & hyperlink.
 * Set enabled to false to disable without altering layout.
 */
export const PDF_CREDIT = {
  enabled: true,
  brand: 'Descripto Pro',
  url: 'https://descriptive-rbi-gr-b.ai.studio/',
  linkText: 'descriptive-rbi-gr-b.ai.studio',
};

/**
 * Tokenizes text and wraps lines to maxWidth while strictly preserving
 * all consecutive spaces, tabs, leading/trailing whitespace, and words.
 */
function wrapTextPreservingExactSpaces(
  rawText: string,
  maxWidth: number,
  measureText: (str: string) => number
): string[] {
  if (!rawText) return [''];

  // If the entire text fits onto one line without overflowing, return it untouched
  if (measureText(rawText) <= maxWidth) {
    return [rawText];
  }

  const lines: string[] = [];
  // Tokenize into words and whitespace runs (preserving consecutive spaces)
  const tokens = rawText.match(/(\S+|\s+)/g) || [rawText];

  let currentLine = '';

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const candidate = currentLine + token;

    if (currentLine.length > 0 && measureText(candidate) > maxWidth) {
      if (/^\s+$/.test(token)) {
        // Token is whitespace that causes an overflow at line end:
        // Push current line, start next line with the whitespace
        lines.push(currentLine);
        currentLine = token;
      } else {
        // Token is a word
        // Check if the single token itself exceeds maxWidth (e.g. extremely long unbroken string)
        if (measureText(token) > maxWidth) {
          if (currentLine.length > 0) {
            lines.push(currentLine);
            currentLine = '';
          }
          // Break the oversized token character by character
          for (const char of token) {
            if (measureText(currentLine + char) > maxWidth) {
              if (currentLine.length > 0) lines.push(currentLine);
              currentLine = char;
            } else {
              currentLine += char;
            }
          }
        } else {
          lines.push(currentLine);
          currentLine = token;
        }
      }
    } else {
      currentLine = candidate;
    }
  }

  if (currentLine.length > 0) {
    lines.push(currentLine);
  }

  return lines;
}

/**
 * Generates an ultra-clean, authentic transcript PDF matching real aspirant papers:
 * - Candidate Name, Total Words written, Time Taken at top
 * - Question in Bold
 * - Actual answer text with zero added formatting, preserving double spaces and blank lines verbatim
 * - For Précis attempts: Includes the source passage and Candidate's Précis section
 */
export function generateAttemptPDF(attempt: Attempt, _style?: string): void {
  if (!HIGHLIGHT_MISSPELLINGS) {
    renderAndSaveAttemptPDF(attempt, null);
    return;
  }

  void (async () => {
    let checker: PdfSpellChecker | null = null;
    try {
      checker = await loadPdfSpellChecker();
    } catch {
      checker = null;
    }
    renderAndSaveAttemptPDF(attempt, checker);
  })();
}

function renderAndSaveAttemptPDF(attempt: Attempt, spellChecker: PdfSpellChecker | null): void {
  // A4 dimensions in pt: 595.28 x 841.89
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 54; // Standard 0.75-inch margin
  const contentWidth = pageWidth - (margin * 2);

  const lineHeight = 16;
  let currentY = margin + 10;

  const candidateName = (attempt.studentName || 'Candidate').trim();
  const wordCount = attempt.wordCount ?? 0;

  // Format Time Taken helper
  const formatTimeTaken = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m ${secs}s`;
    }
    if (mins > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${secs}s`;
  };

  // 1. TOP METADATA BLOCK: Candidate Name, Total Words, Time Taken
  doc.setFont('times', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);

  // Candidate Name
  doc.text('Candidate Name: ', margin, currentY);
  const nameLabelWidth = doc.getTextWidth('Candidate Name: ');
  doc.setFont('times', 'normal');
  doc.text(candidateName.toUpperCase(), margin + nameLabelWidth, currentY);
  currentY += lineHeight;

  // Total Words
  doc.setFont('times', 'bold');
  doc.text('Total Words: ', margin, currentY);
  const wordsLabelWidth = doc.getTextWidth('Total Words: ');
  doc.setFont('times', 'normal');
  doc.text(`${wordCount}`, margin + wordsLabelWidth, currentY);
  currentY += lineHeight;

  // Time Taken
  doc.setFont('times', 'bold');
  doc.text('Time Taken: ', margin, currentY);
  const timeLabelWidth = doc.getTextWidth('Time Taken: ');
  doc.setFont('times', 'normal');
  doc.text(formatTimeTaken(attempt.timeTakenSeconds || 0), margin + timeLabelWidth, currentY);
  currentY += lineHeight + 12; // Gap before Question

  // Check if this is a Précis attempt
  const isPrecis =
    attempt.attemptType === 'precis' ||
    Boolean(attempt.tag && attempt.tag.toLowerCase().includes('precis')) ||
    Boolean(attempt.passageText);

  // =========================================================================
  // PRÉCIS ATTEMPT EXPORT BRANCH
  // =========================================================================
  if (isPrecis) {
    try {
      // 2. INSTRUCTION LINE IN BOLD
      doc.setFont('times', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);

      const instructionLines = wrapTextPreservingExactSpaces(
        cleanPdfText(attempt.question || ''),
        contentWidth,
        (str) => doc.getTextWidth(str)
      );

      for (const insLine of instructionLines) {
        if (currentY + lineHeight > pageHeight - margin) {
          doc.addPage();
          currentY = margin + 10;
        }
        doc.text(insLine, margin, currentY);
        currentY += lineHeight;
      }

      currentY += 14; // Gap before Passage section

      // 3. SECTION: PASSAGE
      // Resolve passage text and metadata
      let resolvedPassageText = attempt.passageText;
      let resolvedPassageTitle = attempt.passageTitle;
      let resolvedPassageSource = attempt.passageSource;

      if (!resolvedPassageText && resolvedPassageTitle) {
        try {
          const libraryPassages = typeof getPrecisPassages === 'function' ? getPrecisPassages() : INITIAL_PRESET_PASSAGES;
          const match = libraryPassages.find(p => p.title.trim().toLowerCase() === resolvedPassageTitle?.trim().toLowerCase());
          if (match) {
            resolvedPassageText = match.passageText;
            if (!resolvedPassageSource) resolvedPassageSource = 'library';
          }
        } catch {
          const match = INITIAL_PRESET_PASSAGES.find(p => p.title.trim().toLowerCase() === resolvedPassageTitle?.trim().toLowerCase());
          if (match) {
            resolvedPassageText = match.passageText;
            if (!resolvedPassageSource) resolvedPassageSource = 'library';
          }
        }
      }

      const pWordCount = attempt.passageWordCount || (resolvedPassageText ? countWords(resolvedPassageText) : undefined);

      // Check if we need a page break before the "Passage" heading to avoid an orphan heading
      if (currentY + (lineHeight * 3) + 20 > pageHeight - margin) {
        doc.addPage();
        currentY = margin + 10;
      }

      // Small bold heading: Passage
      doc.setFont('times', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);
      doc.text('Passage', margin, currentY);
      currentY += lineHeight;

      // Metadata subtitle line: Title · Source · Word count
      const metaParts: string[] = [];
      if (resolvedPassageTitle) {
        metaParts.push(cleanPdfText(resolvedPassageTitle));
      }
      if (resolvedPassageSource) {
        metaParts.push(resolvedPassageSource === 'library' ? 'Source: Library' : 'Source: Custom');
      }
      if (pWordCount) {
        metaParts.push(`${pWordCount} words`);
      }

      if (metaParts.length > 0) {
        const metaLine = metaParts.join('  ·  ');
        doc.setFont('times', 'italic');
        doc.setFontSize(9.5);
        doc.setTextColor(100, 116, 139); // Muted slate gray
        const metaLines = wrapTextPreservingExactSpaces(
          metaLine,
          contentWidth,
          (str) => doc.getTextWidth(str)
        );
        for (const mLine of metaLines) {
          if (currentY + lineHeight > pageHeight - margin) {
            doc.addPage();
            currentY = margin + 10;
          }
          doc.text(mLine, margin, currentY);
          currentY += 13;
        }
        currentY += 4;
      }

      // Passage body text
      if (!resolvedPassageText) {
        doc.setFont('times', 'italic');
        doc.setFontSize(10.5);
        doc.setTextColor(107, 114, 128);
        doc.text('Passage text is not available for this older attempt.', margin, currentY);
        currentY += lineHeight + 8;
      } else {
        doc.setFont('times', 'normal');
        doc.setFontSize(11);
        doc.setTextColor(0, 0, 0);

        const cleanPassage = cleanPdfText(resolvedPassageText);
        const rawPassageParas = cleanPassage.split(/\r?\n/);

        for (let i = 0; i < rawPassageParas.length; i++) {
          const para = rawPassageParas[i];

          if (para === '') {
            if (currentY + lineHeight > pageHeight - margin) {
              doc.addPage();
              currentY = margin + 10;
            } else {
              currentY += lineHeight;
            }
            continue;
          }

          const wrappedLines = wrapTextPreservingExactSpaces(
            para,
            contentWidth,
            (str) => doc.getTextWidth(str)
          );

          for (const line of wrappedLines) {
            if (currentY + lineHeight > pageHeight - margin) {
              doc.addPage();
              currentY = margin + 10;
            }
            doc.text(line, margin, currentY);
            currentY += lineHeight;
          }
        }
      }

      // Clean divider gap before Candidate's Précis
      currentY += 14;
      if (currentY + (lineHeight * 3) + 20 > pageHeight - margin) {
        doc.addPage();
        currentY = margin + 10;
      } else {
        doc.setDrawColor(226, 232, 240); // #E2E8F0 subtle divider line
        doc.setLineWidth(0.5);
        doc.line(margin, currentY, pageWidth - margin, currentY);
        currentY += 14;
      }

      // 4. SECTION: CANDIDATE'S PRÉCIS
      doc.setFont('times', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);
      doc.text(`Candidate's Précis (${wordCount} words)`, margin, currentY);
      currentY += lineHeight + 4;

      doc.setFont('times', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);

      const cleanAnswer = cleanPdfText(attempt.answer || '');
      const rawAnswerParas = cleanAnswer.split(/\r?\n/);
      const precisSpellCtx = createPdfSpellContext(spellChecker);

      for (let i = 0; i < rawAnswerParas.length; i++) {
        const para = rawAnswerParas[i];
        resetSpellContextParagraph(precisSpellCtx);

        if (para === '') {
          if (currentY + lineHeight > pageHeight - margin) {
            doc.addPage();
            currentY = margin + 10;
          } else {
            currentY += lineHeight;
          }
          continue;
        }

        const wrappedLines = wrapTextPreservingExactSpaces(
          para,
          contentWidth,
          (str) => doc.getTextWidth(str)
        );

        for (let lineIdx = 0; lineIdx < wrappedLines.length; lineIdx++) {
          const line = wrappedLines[lineIdx];
          if (currentY + lineHeight > pageHeight - margin) {
            doc.addPage();
            currentY = margin + 10;
          }
          doc.text(line, margin, currentY);
          drawMisspellUnderlines(doc, line, margin, currentY, precisSpellCtx, wrappedLines[lineIdx + 1]);
          currentY += lineHeight;
        }
      }

      addPdfCredit(doc);

      const safeName = candidateName.replace(/[^a-zA-Z0-9_-]/g, '_');
      const safeTag = (attempt.tag || 'Descriptive').replace(/[^a-zA-Z0-9_-]/g, '_');
      doc.save(`${safeName}_${safeTag}_Answer.pdf`);
      return;
    } catch (err) {
      console.error('Error generating précis PDF, falling back to standard format:', err);
      // Fall through to standard layout below if any unexpected error occurs
    }
  }

  // =========================================================================
  // STANDARD (NON-PRÉCIS) EXPORT BRANCH — 100% UNCHANGED LAYOUT
  // =========================================================================
  // 2. QUESTION IN BOLD
  doc.setFont('times', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);

  const questionLines = wrapTextPreservingExactSpaces(
    attempt.question || '',
    contentWidth,
    (str) => doc.getTextWidth(str)
  );

  for (const qLine of questionLines) {
    if (currentY + lineHeight > pageHeight - margin) {
      doc.addPage();
      currentY = margin + 10;
    }
    doc.text(qLine, margin, currentY);
    currentY += lineHeight;
  }

  // Clean paragraph gap between Question and Answer
  currentY += 14;

  // 3. ACTUAL ANSWER TEXT (Preserving all double spaces, tabs, and line breaks exactly as typed)
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);

  const rawParagraphs = (attempt.answer || '').split(/\r?\n/);
  const answerSpellCtx = createPdfSpellContext(spellChecker);

  for (let i = 0; i < rawParagraphs.length; i++) {
    const para = rawParagraphs[i];
    resetSpellContextParagraph(answerSpellCtx);

    if (para === '') {
      // Empty line / paragraph gap
      if (currentY + lineHeight > pageHeight - margin) {
        doc.addPage();
        currentY = margin + 10;
      } else {
        currentY += lineHeight;
      }
      continue;
    }

    const wrappedLines = wrapTextPreservingExactSpaces(
      para,
      contentWidth,
      (str) => doc.getTextWidth(str)
    );

    for (let lineIdx = 0; lineIdx < wrappedLines.length; lineIdx++) {
      const line = wrappedLines[lineIdx];
      if (currentY + lineHeight > pageHeight - margin) {
        doc.addPage();
        currentY = margin + 10;
      }
      doc.text(line, margin, currentY);
      drawMisspellUnderlines(doc, line, margin, currentY, answerSpellCtx, wrappedLines[lineIdx + 1]);
      currentY += lineHeight;
    }
  }

  // Add subtle credit and clickable link to footer of every page
  addPdfCredit(doc);

  // Generate safe filename and trigger download
  const safeName = candidateName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeTag = (attempt.tag || 'Descriptive').replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`${safeName}_${safeTag}_Answer.pdf`);
}

/**
 * Shared helper function to add the credit and clickable link to every page of a PDF.
 * Called just before saving. Wrapped in try/catch to ensure PDF generation is never blocked.
 */
export function addPdfCredit(doc: jsPDF): void {
  try {
    if (!PDF_CREDIT.enabled) return;

    const totalPages = doc.getNumberOfPages();
    const currentYear = new Date().getFullYear();
    const prefixText = `© ${currentYear} ${PDF_CREDIT.brand} · Generated on `;
    const linkText = PDF_CREDIT.linkText;

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    // 25 pt above bottom is ~8.8 mm, safely inside the 54 pt bottom margin
    const footerY = pageHeight - 25;

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      doc.setPage(pageNum);

      // Set font & size to match PDF style (times, normal, 7.5 pt)
      doc.setFont('times', 'normal');
      doc.setFontSize(7.5);

      const prefixWidth = doc.getTextWidth(prefixText);
      const linkWidth = doc.getTextWidth(linkText);
      const totalWidth = prefixWidth + linkWidth;
      const startX = (pageWidth - totalWidth) / 2;
      const linkX = startX + prefixWidth;

      // Draw prefix in muted gray (#6B7280)
      doc.setTextColor(107, 114, 128);
      doc.text(prefixText, startX, footerY);

      // Draw clickable link portion in darker blue-gray (#4B5F8A)
      doc.setTextColor(75, 95, 138);
      doc.text(linkText, linkX, footerY);

      // Attach clickable link annotation for the URL
      if (typeof (doc as any).link === 'function') {
        (doc as any).link(linkX, footerY - 7.5, linkWidth, 9, { url: PDF_CREDIT.url });
      }

      // Reset text color to default black (0, 0, 0)
      doc.setTextColor(0, 0, 0);
    }
  } catch (error) {
    // Failsafe: log warning and continue saving without blocking the download
    console.warn('Failed to add PDF credit footer:', error);
  }
}
