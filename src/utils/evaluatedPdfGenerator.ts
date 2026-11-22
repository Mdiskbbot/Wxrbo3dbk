/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { jsPDF } from 'jspdf';
import { AiEvalResult, AiEvaluation } from '../types/aiEval';

/**
 * Normalizes special unicode characters so standard jsPDF fonts render cleanly.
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

export function generateEvaluatedPDF({
  evaluation,
  candidateName,
  originalAnswer
}: {
  evaluation: AiEvaluation;
  candidateName: string;
  originalAnswer?: string;
}) {
  const result = evaluation.resultJson;
  if (!result) {
    throw new Error('Evaluation result data is missing.');
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const checkPageBreak = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 50) {
      doc.addPage();
      y = margin;
      return true;
    }
    return false;
  };

  // 1. BRAND HEADER BANNER
  doc.setFillColor(59, 53, 86); // #3B3556
  doc.rect(margin, y, contentWidth, 54, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('DESCRIPTO PRO  |  RBI GRADE B PHASE II EVALUATION', margin + 14, y + 24);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(220, 220, 240);
  doc.text('Authentic Descriptive Audit  •  Calibrated Examiner Framework  •  Phase II CBT Simulation', margin + 14, y + 42);

  y += 66;

  // 2. METADATA GRID
  doc.setFillColor(248, 246, 252);
  doc.roundedRect(margin, y, contentWidth, 76, 4, 4, 'F');
  doc.setDrawColor(225, 220, 245);
  doc.setLineWidth(0.8);
  doc.roundedRect(margin, y, contentWidth, 76, 4, 4, 'S');

  doc.setFontSize(8.5);
  doc.setTextColor(120, 115, 140);

  // Row 1
  doc.text('CANDIDATE NAME:', margin + 12, y + 16);
  doc.text('SECTION / TAG:', margin + 200, y + 16);
  doc.text('MAXIMUM MARKS:', margin + 350, y + 16);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(59, 53, 86);
  doc.text(cleanPdfText(candidateName || 'Aspirant'), margin + 12, y + 29);
  doc.text(`${evaluation.tag || 'ESI'} Paper`, margin + 200, y + 29);
  doc.text(`${evaluation.marks} Marks`, margin + 350, y + 29);

  // Row 2
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(120, 115, 140);
  doc.text('WORDS WRITTEN / LIMIT:', margin + 12, y + 48);
  doc.text('EVALUATION DATE:', margin + 200, y + 48);
  doc.text('EVALUATOR BENCHMARK:', margin + 350, y + 48);

  const wordLimit = evaluation.marks === 15 ? 600 : 400;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(59, 53, 86);
  doc.text(`${evaluation.wordCount} / ${wordLimit} words (${result.wordLimitAudit?.ratioPercent || 100}%)`, margin + 12, y + 61);
  doc.text(new Date(evaluation.completedAt || evaluation.createdAt).toLocaleDateString(), margin + 200, y + 61);
  doc.text(result.evaluatorTitle || 'RBI Examiner Standard', margin + 350, y + 61);

  y += 86;

  // 3. QUESTION BOX
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(59, 53, 86);
  doc.text('EXAMINATION QUESTION:', margin, y + 10);
  y += 16;

  const qLines = doc.splitTextToSize(cleanPdfText(evaluation.question), contentWidth - 16);
  const qBoxHeight = qLines.length * 12 + 14;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(215, 210, 235);
  doc.roundedRect(margin, y, contentWidth, qBoxHeight, 4, 4, 'FD');

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9);
  doc.setTextColor(45, 40, 70);
  doc.text(qLines, margin + 8, y + 13);

  y += qBoxHeight + 12;

  // 4. SCORE SUMMARY CARD
  checkPageBreak(80);
  doc.setFillColor(238, 242, 255); // Indigo-50
  doc.roundedRect(margin, y, contentWidth, 68, 6, 6, 'F');
  doc.setDrawColor(199, 210, 254);
  doc.roundedRect(margin, y, contentWidth, 68, 6, 6, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(49, 46, 129);
  doc.text('OVERALL SCORE & PERFORMANCE BAND', margin + 14, y + 20);

  doc.setFontSize(22);
  doc.setTextColor(99, 102, 241);
  doc.text(`${result.totalAwarded} / ${result.maxMarks}`, margin + 14, y + 50);

  doc.setFontSize(10);
  doc.setTextColor(67, 56, 202);
  doc.text(`(${result.percentage}%)`, margin + 135, y + 48);

  // Grade badge pill
  doc.setFillColor(224, 231, 255);
  doc.roundedRect(margin + 200, y + 32, 280, 24, 12, 12, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(55, 48, 163);
  doc.text(`Grade: ${cleanPdfText(result.gradeBand)}`, margin + 214, y + 48);

  y += 80;

  // 5. CRITERIA BREAKDOWN TABLE
  checkPageBreak(120);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(59, 53, 86);
  doc.text('SECTIONAL CRITERIA BREAKDOWN', margin, y + 10);
  y += 18;

  // Table Header
  doc.setFillColor(240, 237, 248);
  doc.rect(margin, y, contentWidth, 20, 'F');
  doc.setDrawColor(215, 210, 235);
  doc.rect(margin, y, contentWidth, 20, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(80, 75, 100);
  doc.text('CRITERION', margin + 8, y + 13);
  doc.text('MAX', margin + 180, y + 13);
  doc.text('AWARDED', margin + 225, y + 13);
  doc.text('EXAMINER REMARK', margin + 290, y + 13);

  y += 20;

  // Table Rows
  doc.setFont('helvetica', 'normal');
  for (const c of result.criteriaScores) {
    const remarkLines = doc.splitTextToSize(cleanPdfText(c.remarks), contentWidth - 295);
    const rowHeight = Math.max(22, remarkLines.length * 10 + 10);

    checkPageBreak(rowHeight);

    doc.setDrawColor(235, 230, 245);
    doc.rect(margin, y, contentWidth, rowHeight, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(59, 53, 86);
    doc.text(cleanPdfText(c.name), margin + 8, y + 14);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(110, 105, 130);
    doc.text(`${c.maxMarks}`, margin + 185, y + 14);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(99, 102, 241);
    doc.text(`${c.awardedMarks}`, margin + 235, y + 14);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 55, 80);
    doc.setFontSize(8);
    doc.text(remarkLines, margin + 290, y + 12);

    y += rowHeight;
  }

  y += 18;

  // 6. EXAMINER OVERALL REMARKS
  checkPageBreak(100);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(59, 53, 86);
  doc.text('EXAMINER OVERALL SYNTHESIS', margin, y + 10);
  y += 18;

  const overallLines = doc.splitTextToSize(cleanPdfText(result.overallRemarks), contentWidth - 20);
  const overallBoxHeight = overallLines.length * 11 + 16;
  checkPageBreak(overallBoxHeight);

  doc.setFillColor(252, 251, 255);
  doc.setDrawColor(220, 215, 240);
  doc.roundedRect(margin, y, contentWidth, overallBoxHeight, 4, 4, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(50, 45, 75);
  doc.text(overallLines, margin + 10, y + 14);

  y += overallBoxHeight + 18;

  // 7. QUESTION COVERAGE
  checkPageBreak(90);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(59, 53, 86);
  doc.text('QUESTION COVERAGE AUDIT', margin, y + 10);
  y += 18;

  if (result.questionCoverage) {
    const answeredText = result.questionCoverage.answeredParts?.map(p => `• ${p}`).join('\n') || '• Main theme addressed';
    const missedText = result.questionCoverage.missedParts?.map(p => `• ${p}`).join('\n') || '• No critical subparts missed';

    const halfWidth = (contentWidth - 10) / 2;

    const ansLines = doc.splitTextToSize(cleanPdfText(answeredText), halfWidth - 16);
    const missLines = doc.splitTextToSize(cleanPdfText(missedText), halfWidth - 16);
    const cardHeight = Math.max(ansLines.length, missLines.length) * 10 + 32;

    checkPageBreak(cardHeight);

    // Left: Answered (Green tinted)
    doc.setFillColor(240, 253, 244);
    doc.setDrawColor(187, 247, 208);
    doc.roundedRect(margin, y, halfWidth, cardHeight, 4, 4, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(22, 101, 52);
    doc.text('SUBPARTS ADDRESSED [OK]', margin + 8, y + 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(30, 80, 50);
    doc.text(ansLines, margin + 8, y + 26);

    // Right: Missed (Rose tinted)
    doc.setFillColor(255, 241, 242);
    doc.setDrawColor(254, 205, 211);
    doc.roundedRect(margin + halfWidth + 10, y, halfWidth, cardHeight, 4, 4, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(159, 18, 57);
    doc.text('CRUCIAL DIMENSIONS MISSED', margin + halfWidth + 18, y + 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(136, 19, 55);
    doc.text(missLines, margin + halfWidth + 18, y + 26);

    y += cardHeight + 18;
  }

  // 8. FACT & DATA AUDIT (with verbatim quotes)
  if (result.factAudit && result.factAudit.length > 0) {
    checkPageBreak(80);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(59, 53, 86);
    doc.text('FACT & ECONOMIC DATA AUDIT', margin, y + 10);
    y += 18;

    for (const item of result.factAudit) {
      const quoteLines = doc.splitTextToSize(`"${cleanPdfText(item.quoteFromAnswer)}"`, contentWidth - 24);
      const noteLines = doc.splitTextToSize(`Examiner Audit: ${cleanPdfText(item.correctionOrNote)}`, contentWidth - 24);
      const itemHeight = (quoteLines.length + noteLines.length) * 10 + 26;

      checkPageBreak(itemHeight);

      doc.setFillColor(item.isAccurate ? 240 : 255, item.isAccurate ? 253 : 241, item.isAccurate ? 244 : 242);
      doc.setDrawColor(item.isAccurate ? 187 : 254, item.isAccurate ? 247 : 205, item.isAccurate ? 208 : 211);
      doc.roundedRect(margin, y, contentWidth, itemHeight, 3, 3, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(item.isAccurate ? 22 : 159, item.isAccurate ? 101 : 18, item.isAccurate ? 52 : 57);
      doc.text(item.isAccurate ? '✓ VERIFIED ACCURATE FACT' : '⚠ FACTUAL ERROR / DATA CORRECTION', margin + 10, y + 12);

      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(70, 65, 90);
      doc.text(quoteLines, margin + 10, y + 23);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(item.isAccurate ? 25 : 140, item.isAccurate ? 95 : 20, item.isAccurate ? 45 : 40);
      doc.text(noteLines, margin + 10, y + 23 + quoteLines.length * 10);

      y += itemHeight + 6;
    }
    y += 12;
  }

  // 9. LANGUAGE & PRESENTATION
  if (result.languageAudit && result.languageAudit.length > 0) {
    checkPageBreak(80);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(59, 53, 86);
    doc.text('SYNTAX & EXPRESSION CORRECTIONS', margin, y + 10);
    y += 18;

    for (const item of result.languageAudit) {
      const textToWrap = `Candidate Excerpt: "${cleanPdfText(item.originalText)}" -> Suggested: "${cleanPdfText(item.suggestedCorrection)}" (${item.explanation})`;
      const lLines = doc.splitTextToSize(textToWrap, contentWidth - 20);
      const lHeight = lLines.length * 10 + 12;

      checkPageBreak(lHeight);

      doc.setFillColor(248, 246, 252);
      doc.setDrawColor(225, 220, 245);
      doc.roundedRect(margin, y, contentWidth, lHeight, 3, 3, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(60, 55, 80);
      doc.text(lLines, margin + 10, y + 12);

      y += lHeight + 4;
    }
    y += 12;
  }

  // 10. VALUE ADDS & SUGGESTED STRUCTURE
  if (result.missedValueAdds && result.missedValueAdds.length > 0) {
    checkPageBreak(70);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(59, 53, 86);
    doc.text('HIGH-YIELD VALUE ADDS (REPORTS, COMMITTEES & DATA)', margin, y + 10);
    y += 18;

    const valueAddText = result.missedValueAdds.map(v => `• ${v}`).join('\n');
    const vaLines = doc.splitTextToSize(cleanPdfText(valueAddText), contentWidth - 20);
    const vaHeight = vaLines.length * 11 + 14;

    checkPageBreak(vaHeight);

    doc.setFillColor(254, 252, 232); // amber-50
    doc.setDrawColor(254, 240, 138);
    doc.roundedRect(margin, y, contentWidth, vaHeight, 4, 4, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(113, 63, 18);
    doc.text(vaLines, margin + 10, y + 13);

    y += vaHeight + 18;
  }

  // 11. TOP STRENGTHS & IMPROVEMENTS
  checkPageBreak(80);
  const halfWidth = (contentWidth - 10) / 2;
  const strText = (result.topStrengths || []).map((s, i) => `${i + 1}. ${s}`).join('\n');
  const impText = (result.topImprovements || []).map((s, i) => `${i + 1}. ${s}`).join('\n');

  const strLines = doc.splitTextToSize(cleanPdfText(strText), halfWidth - 16);
  const impLines = doc.splitTextToSize(cleanPdfText(impText), halfWidth - 16);
  const boxH = Math.max(strLines.length, impLines.length) * 11 + 32;

  checkPageBreak(boxH);

  doc.setFillColor(240, 249, 255);
  doc.setDrawColor(186, 230, 253);
  doc.roundedRect(margin, y, halfWidth, boxH, 4, 4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(3, 105, 161);
  doc.text('KEY STRENGTHS', margin + 8, y + 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(12, 74, 110);
  doc.text(strLines, margin + 8, y + 26);

  doc.setFillColor(255, 247, 237);
  doc.setDrawColor(254, 215, 170);
  doc.roundedRect(margin + halfWidth + 10, y, halfWidth, boxH, 4, 4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(194, 65, 12);
  doc.text('TOP AREAS FOR IMPROVEMENT', margin + halfWidth + 18, y + 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(124, 45, 18);
  doc.text(impLines, margin + halfWidth + 18, y + 26);

  y += boxH + 18;

  // 12. OPTIONAL ORIGINAL SCRIPT APPEND
  if (originalAnswer) {
    checkPageBreak(100);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(59, 53, 86);
    doc.text('CANDIDATE SUBMITTED SCRIPT (AUDITED)', margin, y + 10);
    y += 18;

    const ansLines = doc.splitTextToSize(cleanPdfText(originalAnswer), contentWidth - 16);
    const ansBoxHeight = ansLines.length * 10 + 16;

    checkPageBreak(ansBoxHeight);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(220, 215, 240);
    doc.roundedRect(margin, y, contentWidth, ansBoxHeight, 4, 4, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(60, 55, 80);
    doc.text(ansLines, margin + 8, y + 12);

    y += ansBoxHeight + 18;
  }

  // 13. DISCLAIMER NOTE
  checkPageBreak(40);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(130, 125, 150);
  doc.text(
    cleanPdfText(
      'Disclaimer: This evaluation is generated by the Descripto Pro AI Examiner calibrated against official RBI Grade B Phase II descriptive marking frameworks. It is designed for preparatory feedback and diagnostic practice.'
    ),
    margin,
    y + 10,
    { maxWidth: contentWidth }
  );

  // 14. FOOTERS ON EVERY PAGE
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(220, 215, 240);
    doc.setLineWidth(0.5);
    doc.line(margin, pageHeight - 32, pageWidth - margin, pageHeight - 32);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(130, 125, 150);
    doc.text(`Descripto Pro  •  Candidate: ${cleanPdfText(candidateName)}  •  ${evaluation.tag || 'ESI'}`, margin, pageHeight - 20);

    doc.setFont('helvetica', 'bold');
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin - 50, pageHeight - 20);
  }

  // Generate File Name
  const cleanQ = evaluation.question.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20) || 'Question';
  const cleanCandidate = (candidateName || 'Candidate').replace(/[^a-zA-Z0-9]/g, '');
  const dateStr = new Date().toISOString().split('T')[0];
  const fileName = `RBI_Eval_${cleanQ}_${cleanCandidate}_${dateStr}.pdf`;

  doc.save(fileName);
}

/**
 * Fallback: Generate Plain Text Report if PDF fails or on user demand.
 */
export function generateEvaluatedTextReport({
  evaluation,
  candidateName,
  originalAnswer
}: {
  evaluation: AiEvaluation;
  candidateName: string;
  originalAnswer?: string;
}) {
  const result = evaluation.resultJson;
  if (!result) {
    throw new Error('Evaluation result data is missing.');
  }

  const lines = [
    '================================================================================',
    '        DESCRIPTO PRO  |  RBI GRADE B PHASE II DESCRIPTIVE EVALUATION REPORT',
    '================================================================================',
    `Candidate Name       : ${candidateName}`,
    `Subject / Tag        : ${evaluation.tag || 'ESI'}`,
    `Question Marks       : ${evaluation.marks} Marks`,
    `Words Written / Limit: ${evaluation.wordCount} / ${evaluation.marks === 15 ? 600 : 400} words (${result.wordLimitAudit?.ratioPercent || 100}%)`,
    `Evaluator Benchmark  : ${result.evaluatorTitle || 'RBI Examiner Standard'}`,
    `Evaluation Date      : ${new Date(evaluation.completedAt || evaluation.createdAt).toLocaleString()}`,
    '--------------------------------------------------------------------------------',
    '',
    'QUESTION PROMPT:',
    evaluation.question,
    '',
    '--------------------------------------------------------------------------------',
    'OVERALL SCORE SUMMARY:',
    `Awarded Marks : ${result.totalAwarded} / ${result.maxMarks} (${result.percentage}%)`,
    `Grade Band    : ${result.gradeBand}`,
    '--------------------------------------------------------------------------------',
    '',
    'SECTIONAL CRITERIA BREAKDOWN:',
    ...(result.criteriaScores || []).map(
      c => `[${c.name.toUpperCase()}] Max: ${c.maxMarks} | Awarded: ${c.awardedMarks}\nRemark: ${c.remarks}\n`
    ),
    '--------------------------------------------------------------------------------',
    'EXAMINER SYNTHESIS & REMARKS:',
    result.overallRemarks,
    '',
    '--------------------------------------------------------------------------------',
    'QUESTION COVERAGE:',
    'Answered Aspects:',
    ...(result.questionCoverage?.answeredParts || []).map(p => `  + ${p}`),
    'Missed Dimensions:',
    ...(result.questionCoverage?.missedParts || []).map(p => `  - ${p}`),
    '',
    '--------------------------------------------------------------------------------',
    'FACT & ECONOMIC DATA AUDIT:',
    ...(result.factAudit || []).map(
      f => `  [${f.isAccurate ? 'ACCURATE' : 'CORRECTION NEEDED'}] "${f.quoteFromAnswer}"\n  -> Note: ${f.correctionOrNote}\n`
    ),
    '--------------------------------------------------------------------------------',
    'LANGUAGE & SYNTAX REVISIONS:',
    ...(result.languageAudit || []).map(
      l => `  Excerpt: "${l.originalText}" -> Correction: "${l.suggestedCorrection}" (${l.explanation})`
    ),
    '',
    '--------------------------------------------------------------------------------',
    'HIGH-YIELD VALUE ADDS (COMMITTEES, REPORTS & DATA):',
    ...(result.missedValueAdds || []).map(v => `  * ${v}`),
    '',
    '--------------------------------------------------------------------------------',
    'TOP STRENGTHS:',
    ...(result.topStrengths || []).map((s, i) => `  ${i + 1}. ${s}`),
    '',
    'TOP AREAS FOR IMPROVEMENT:',
    ...(result.topImprovements || []).map((s, i) => `  ${i + 1}. ${s}`),
    '',
    ...(originalAnswer ? [
      '================================================================================',
      'ORIGINAL CANDIDATE ANSWER SCRIPT:',
      '================================================================================',
      originalAnswer,
      ''
    ] : []),
    '================================================================================',
    'Descripto Pro  •  RBI Grade B Phase II Examiner Simulation  •  End of Report',
    '================================================================================'
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const cleanQ = evaluation.question.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20) || 'Question';
  const cleanCandidate = (candidateName || 'Candidate').replace(/[^a-zA-Z0-9]/g, '');
  link.download = `RBI_Eval_${cleanQ}_${cleanCandidate}_${new Date().toISOString().split('T')[0]}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
