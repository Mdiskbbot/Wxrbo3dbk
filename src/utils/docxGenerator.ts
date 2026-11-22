/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Document, Packer, Paragraph, TextRun } from 'docx';
import { Attempt } from '../types';
import { getPrecisPassages } from './storage';
import { INITIAL_PRESET_PASSAGES } from '../config/precisConfig';
import { countWords } from './wordCounter';

export function generateAttemptDOCX(attempt: Attempt): void {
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

  const candidateName = (attempt.studentName || 'Candidate').trim().toUpperCase();
  const totalWords = `${attempt.wordCount ?? 0}`;
  const timeTaken = formatTimeTaken(attempt.timeTakenSeconds || 0);

  // Split question by line breaks
  const questionLines = (attempt.question || '').split(/\r?\n/);

  // Split answer by line breaks to preserve exact formatting, blank lines, and whitespace
  const answerLines = (attempt.answer || '').split(/\r?\n/);

  // Check if this is a Précis attempt
  const isPrecis =
    attempt.attemptType === 'precis' ||
    Boolean(attempt.tag && attempt.tag.toLowerCase().includes('precis')) ||
    Boolean(attempt.passageText);

  let children: Paragraph[] = [];

  if (isPrecis) {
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

    const metaParts: string[] = [];
    if (resolvedPassageTitle) metaParts.push(resolvedPassageTitle);
    if (resolvedPassageSource) metaParts.push(resolvedPassageSource === 'library' ? 'Source: Library' : 'Source: Custom');
    if (pWordCount) metaParts.push(`${pWordCount} words`);

    children = [
      // 1. Candidate Name
      new Paragraph({
        children: [
          new TextRun({ text: "Candidate Name: ", bold: true, font: "Times New Roman", size: 22 }),
          new TextRun({ text: candidateName, font: "Times New Roman", size: 22 }),
        ],
        spacing: { after: 60 },
      }),

      // 2. Total Words
      new Paragraph({
        children: [
          new TextRun({ text: "Total Words: ", bold: true, font: "Times New Roman", size: 22 }),
          new TextRun({ text: totalWords, font: "Times New Roman", size: 22 }),
        ],
        spacing: { after: 60 },
      }),

      // 3. Time Taken
      new Paragraph({
        children: [
          new TextRun({ text: "Time Taken: ", bold: true, font: "Times New Roman", size: 22 }),
          new TextRun({ text: timeTaken, font: "Times New Roman", size: 22 }),
        ],
        spacing: { after: 200 },
      }),

      // 4. Instruction / Question in Bold
      ...questionLines.map(line => 
        new Paragraph({
          children: [
            new TextRun({ text: line, bold: true, font: "Times New Roman", size: 22, color: "000000" }),
          ],
          spacing: { after: 100 },
        })
      ),

      // Paragraph spacer between Instruction and Passage
      new Paragraph({
        children: [],
        spacing: { after: 120 },
      }),

      // 5. Section: Passage Heading
      new Paragraph({
        children: [
          new TextRun({ text: "Passage", bold: true, font: "Times New Roman", size: 22, color: "000000" }),
        ],
        spacing: { after: 60 },
      }),

      // Metadata subtitle line if available
      ...(metaParts.length > 0 ? [
        new Paragraph({
          children: [
            new TextRun({ text: metaParts.join('  ·  '), italics: true, font: "Times New Roman", size: 20, color: "64748B" }),
          ],
          spacing: { after: 120 },
        })
      ] : []),

      // Passage Body
      ...(resolvedPassageText ? (
        resolvedPassageText.split(/\r?\n/).map(line => 
          new Paragraph({
            children: [
              new TextRun({ text: line, font: "Times New Roman", size: 22, color: "000000" }),
            ],
            spacing: { after: 100 },
          })
        )
      ) : [
        new Paragraph({
          children: [
            new TextRun({ text: "Passage text is not available for this older attempt.", italics: true, font: "Times New Roman", size: 22, color: "6B7280" }),
          ],
          spacing: { after: 120 },
        })
      ]),

      // Paragraph spacer between Passage and Candidate's Précis
      new Paragraph({
        children: [],
        spacing: { after: 140 },
      }),

      // 6. Section: Candidate's Précis Heading
      new Paragraph({
        children: [
          new TextRun({ text: `Candidate's Précis (${attempt.wordCount ?? 0} words)`, bold: true, font: "Times New Roman", size: 22, color: "000000" }),
        ],
        spacing: { after: 100 },
      }),

      // Candidate's Précis Answer lines
      ...answerLines.map(line => 
        new Paragraph({
          children: [
            new TextRun({
              text: line,
              font: "Times New Roman",
              size: 22,
              color: "000000",
            }),
          ],
          spacing: { after: 100 },
        })
      ),
    ];
  } else {
    // EXACT UNTOUCHED NON-PRÉCIS STRUCTURE
    children = [
      // 1. Candidate Name
      new Paragraph({
        children: [
          new TextRun({ text: "Candidate Name: ", bold: true, font: "Times New Roman", size: 22 }),
          new TextRun({ text: candidateName, font: "Times New Roman", size: 22 }),
        ],
        spacing: { after: 60 },
      }),

      // 2. Total Words
      new Paragraph({
        children: [
          new TextRun({ text: "Total Words: ", bold: true, font: "Times New Roman", size: 22 }),
          new TextRun({ text: totalWords, font: "Times New Roman", size: 22 }),
        ],
        spacing: { after: 60 },
      }),

      // 3. Time Taken
      new Paragraph({
        children: [
          new TextRun({ text: "Time Taken: ", bold: true, font: "Times New Roman", size: 22 }),
          new TextRun({ text: timeTaken, font: "Times New Roman", size: 22 }),
        ],
        spacing: { after: 200 },
      }),

      // 4. Question in Bold
      ...questionLines.map(line => 
        new Paragraph({
          children: [
            new TextRun({ text: line, bold: true, font: "Times New Roman", size: 22, color: "000000" }),
          ],
          spacing: { after: 100 },
        })
      ),

      // Paragraph spacer between Question and Answer
      new Paragraph({
        children: [],
        spacing: { after: 120 },
      }),

      // 5. Actual Candidate Answer (Preserving exact whitespace and line breaks)
      ...answerLines.map(line => 
        new Paragraph({
          children: [
            new TextRun({
              text: line,
              font: "Times New Roman",
              size: 22,
              color: "000000",
            }),
          ],
          spacing: { after: 100 },
        })
      ),
    ];
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  Packer.toBlob(doc).then((blob) => {
    const safeName = candidateName.replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeTag = (attempt.tag || 'Descriptive').replace(/[^a-zA-Z0-9_-]/g, '_');
    const cleanFilename = `${safeName}_${safeTag}_Answer.docx`;
    
    const url = URL.createObjectURL(blob);
    const downloadLink = document.createElement('a');
    downloadLink.href = url;
    downloadLink.download = cleanFilename;
    
    document.body.appendChild(downloadLink);
    downloadLink.click();
    
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(url);
  }).catch((error) => {
    console.error("Failed to generate DOCX file:", error);
  });
}
