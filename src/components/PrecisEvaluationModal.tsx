/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  X, 
  Copy, 
  Check, 
  Download, 
  Award, 
  AlertTriangle, 
  CheckCircle2, 
  BookOpen, 
  FileText, 
  Scissors, 
  Clock, 
  Layers, 
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Info
} from 'lucide-react';
import { Attempt } from '../types';
import { PRECIS_CONFIG, generateMasterEvaluationPrompt } from '../config/precisConfig';
import { 
  countWords, 
  analyzeLiftedText, 
  detectFirstPersonAndOpinions, 
  detectDirectQuotes, 
  analyzeSentenceStructure 
} from '../utils/wordCounter';

interface PrecisEvaluationModalProps {
  isOpen: boolean;
  onClose: () => void;
  attempt: Attempt;
}

export default function PrecisEvaluationModal({
  isOpen,
  onClose,
  attempt
}: PrecisEvaluationModalProps) {
  const [activeTab, setActiveTab] = useState<'audit' | 'prompt' | 'sideBySide' | 'model'>('audit');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  // Passage and Precis metrics
  const passageText = attempt.passageText || '';
  const precisText = attempt.answer || '';
  const passageWordCount = attempt.passageWordCount || countWords(passageText);
  const precisWordCount = attempt.wordCount || countWords(precisText);

  const targetWords = attempt.precisTargetWords || Math.round(passageWordCount / 3);
  const minAllowedWords = attempt.precisMinWords || Math.round(targetWords * 0.9);
  const maxAllowedWords = attempt.precisMaxWords || Math.round(targetWords * 1.1);

  // Deterministic local audits
  const liftedAudit = useMemo(() => {
    return analyzeLiftedText(passageText, precisText);
  }, [passageText, precisText]);

  const firstPersonFlags = useMemo(() => {
    return detectFirstPersonAndOpinions(precisText);
  }, [precisText]);

  const hasQuotes = useMemo(() => {
    return detectDirectQuotes(precisText);
  }, [precisText]);

  const sentenceAudit = useMemo(() => {
    return analyzeSentenceStructure(precisText);
  }, [precisText]);

  // Word limit compliance calculation
  const isWithinBand = precisWordCount >= minAllowedWords && precisWordCount <= maxAllowedWords;
  const isTooShort = precisWordCount < minAllowedWords;
  const isTooLong = precisWordCount > maxAllowedWords;

  // Local deterministic score breakdown (Total: 30 Marks)
  const deterministicScore = useMemo(() => {
    // 1. Content Coverage (Max: 12)
    // Assessed by word sufficiency & length adequacy
    let contentMarks = 10;
    if (precisWordCount < minAllowedWords * 0.7) contentMarks = 6;
    else if (precisWordCount < minAllowedWords) contentMarks = 8.5;

    // 2. Conciseness & Own Words (Max: 6)
    // Heavily penalized for lifted verbatim text (>15% lifted)
    let concisenessMarks = 5.5;
    if (liftedAudit.copiedPercentage > 30) concisenessMarks = 2.0;
    else if (liftedAudit.copiedPercentage > 15) concisenessMarks = 3.5;
    else if (liftedAudit.copiedPercentage > 5) concisenessMarks = 4.5;

    // 3. Coherence & Flow (Max: 4.5)
    let coherenceMarks = 4.0;
    if (sentenceAudit.avgSentenceWords > 35) coherenceMarks = 3.0; // run-on sentences

    // 4. Language & Tone (Max: 4.5)
    let languageMarks = 4.0;
    if (firstPersonFlags.length > 0) languageMarks -= Math.min(2.0, firstPersonFlags.length * 0.5);
    if (hasQuotes) languageMarks -= 1.0;
    languageMarks = Math.max(1.0, languageMarks);

    // 5. Word Limit Adherence (Max: 3)
    let wordLimitMarks = 3.0;
    if (!isWithinBand) {
      const deviation = isTooShort 
        ? (minAllowedWords - precisWordCount) 
        : (precisWordCount - maxAllowedWords);
      wordLimitMarks = Math.max(0.5, 3.0 - (deviation * 0.05));
    }

    const totalAwarded = Number((contentMarks + concisenessMarks + coherenceMarks + languageMarks + wordLimitMarks).toFixed(1));
    const percentage = Math.round((totalAwarded / 30) * 100);

    return {
      contentMarks,
      concisenessMarks,
      coherenceMarks,
      languageMarks,
      wordLimitMarks,
      totalAwarded,
      percentage
    };
  }, [precisWordCount, minAllowedWords, maxAllowedWords, isWithinBand, isTooShort, liftedAudit, firstPersonFlags, hasQuotes, sentenceAudit]);

  // Standardized Master Evaluation Prompt
  const masterPrompt = useMemo(() => {
    return generateMasterEvaluationPrompt({
      passageTitle: attempt.passageTitle,
      passageText,
      candidatePrecis: precisText,
      passageWordCount,
      precisWordCount,
      targetWords,
      minAllowedWords,
      maxAllowedWords,
      copiedWordsCount: liftedAudit.copiedWordsCount,
      copiedPercentage: liftedAudit.copiedPercentage
    });
  }, [attempt.passageTitle, passageText, precisText, passageWordCount, precisWordCount, targetWords, minAllowedWords, maxAllowedWords, liftedAudit]);

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(masterPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  };

  const handleCopyScript = () => {
    navigator.clipboard.writeText(precisText);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2500);
  };

  // Export full transcript as text file
  const handleDownloadTranscript = () => {
    const content = `================================================================================
RBI GRADE B PHASE II - PRECIS WRITING EXAMINATION REPORT
Candidate: ${attempt.studentName}
Date: ${new Date(attempt.submittedAt).toLocaleString()}
Paper: ${PRECIS_CONFIG.paperName}
Section: ${PRECIS_CONFIG.section}
Marks: ${deterministicScore.totalAwarded} / 30 (${deterministicScore.percentage}%)
Time Taken: ${Math.floor(attempt.timeTakenSeconds / 60)}m ${attempt.timeTakenSeconds % 60}s
================================================================================

PASSAGE SPECIFICATIONS:
Title: ${attempt.passageTitle || 'Custom Passage'}
Passage Words: ${passageWordCount} words
Précis Target Limit: ${targetWords} words
Allowed Band (±10%): ${minAllowedWords} to ${maxAllowedWords} words
Candidate Précis Words: ${precisWordCount} words (${isWithinBand ? 'WITHIN ALLOWABLE BAND' : isTooShort ? 'BELOW MINIMUM BAND' : 'EXCEEDED MAXIMUM BAND'})

--------------------------------------------------------------------------------
DETERMINISTIC EVALUATION SCORECARD:
1. Content Coverage: ${deterministicScore.contentMarks} / 12.0
2. Conciseness & Own Words: ${deterministicScore.concisenessMarks} / 6.0 (Verbatim Lifted Text: ${liftedAudit.copiedPercentage}%)
3. Coherence & Structure: ${deterministicScore.coherenceMarks} / 4.5
4. Language & Tone: ${deterministicScore.languageMarks} / 4.5 (First-person pronouns: ${firstPersonFlags.length}, Quotes: ${hasQuotes ? 'Yes' : 'No'})
5. Word Limit & Format: ${deterministicScore.wordLimitMarks} / 3.0
TOTAL MARKS: ${deterministicScore.totalAwarded} / 30.0

--------------------------------------------------------------------------------
CANDIDATE PRÉCIS SUBMISSION:
${precisText}

--------------------------------------------------------------------------------
REFERENCE PASSAGE TEXT:
${passageText}

--------------------------------------------------------------------------------
STANDARDIZED MASTER AI EVALUATION PROMPT:
(Copy this prompt into ChatGPT, Claude, Gemini, or DeepSeek for full qualitative grading)

${masterPrompt}
`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RBI-Precis-${attempt.studentName.replace(/\s+/g, '_')}-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border-2 border-slate-300 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-fadeIn">
        
        {/* MODAL HEADER */}
        <div className="bg-[#1b365d] text-white p-4 sm:p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/60 border border-blue-400 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-sky-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-blue-800 text-sky-200 px-2 py-0.5 rounded">
                  Paper II • English Writing Skills
                </span>
                <span className="text-[10px] font-mono text-slate-300">
                  {new Date(attempt.submittedAt).toLocaleDateString()}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                Précis Writing Evaluation Report & Audit
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-300 hover:text-white p-2 rounded-lg hover:bg-white/10 cursor-pointer transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* TOP SUMMARY STRIP: TOTAL MARKS & BAND STATUS */}
        <div className="bg-slate-50 border-b border-slate-200 p-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase block font-mono">
                Total Score
              </span>
              <div className="text-2xl font-black text-slate-900">
                {deterministicScore.totalAwarded} <span className="text-xs text-slate-500 font-normal">/ 30.0 ({deterministicScore.percentage}%)</span>
              </div>
            </div>

            <div className="border-l border-slate-300 pl-4">
              <span className="text-[10px] text-slate-500 font-bold uppercase block font-mono">
                Word Count Compliance
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`text-xs font-bold px-2 py-0.5 rounded border ${
                  isWithinBand 
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300' 
                    : isTooShort 
                      ? 'bg-amber-50 text-amber-800 border-amber-300' 
                      : 'bg-red-50 text-red-800 border-red-300'
                }`}>
                  {precisWordCount} words (Target: {minAllowedWords}–{maxAllowedWords}w)
                </span>
              </div>
            </div>

            <div className="border-l border-slate-300 pl-4 hidden sm:block">
              <span className="text-[10px] text-slate-500 font-bold uppercase block font-mono">
                Lifted Verbatim Text
              </span>
              <div className="text-sm font-bold text-slate-800 mt-0.5">
                {liftedAudit.copiedPercentage}% <span className="text-xs font-normal text-slate-500">({liftedAudit.copiedWordsCount} words)</span>
              </div>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyPrompt}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              title="Copy Master Prompt for ChatGPT/Claude"
            >
              {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedPrompt ? 'Prompt Copied!' : 'Copy Master AI Prompt'}</span>
            </button>

            <button
              onClick={handleDownloadTranscript}
              className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              title="Download Full Text Report"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Report</span>
            </button>
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-200 bg-white shrink-0 overflow-x-auto">
          <button
            onClick={() => setActiveTab('audit')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'audit'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Deterministic Audit & Rubric
          </button>

          <button
            onClick={() => setActiveTab('prompt')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'prompt'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Master AI Evaluation Prompt</span>
          </button>

          <button
            onClick={() => setActiveTab('sideBySide')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'sideBySide'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Side-by-Side Comparison
          </button>

          {attempt.passageText && (
            <button
              onClick={() => setActiveTab('model')}
              className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'model'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Exam Writing Tips
            </button>
          )}
        </div>

        {/* TAB CONTENTS (SCROLLABLE) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/50">
          
          {/* TAB 1: DETERMINISTIC AUDIT & RUBRIC BREAKDOWN */}
          {activeTab === 'audit' && (
            <div className="space-y-6">
              
              {/* 5-Criteria Rubric Breakdown */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Award className="w-4 h-4 text-blue-700" />
                  Official 5-Criteria Rubric Breakdown (30 Marks)
                </h4>

                <div className="space-y-3">
                  {/* 1. Content Coverage */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-700">1. Content Coverage & Salient Ideas (40%)</span>
                      <span className="font-mono font-bold text-slate-900">{deterministicScore.contentMarks} / 12.0</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: `${(deterministicScore.contentMarks / 12) * 100}%` }}></div>
                    </div>
                  </div>

                  {/* 2. Conciseness & Own Words */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-700">2. Conciseness & Own-Words Paraphrasing (20%)</span>
                      <span className="font-mono font-bold text-slate-900">{deterministicScore.concisenessMarks} / 6.0</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${liftedAudit.copiedPercentage > 15 ? 'bg-amber-500' : 'bg-emerald-600'}`} style={{ width: `${(deterministicScore.concisenessMarks / 6) * 100}%` }}></div>
                    </div>
                  </div>

                  {/* 3. Coherence & Flow */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-700">3. Coherence, Logic & Structure (15%)</span>
                      <span className="font-mono font-bold text-slate-900">{deterministicScore.coherenceMarks} / 4.5</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: `${(deterministicScore.coherenceMarks / 4.5) * 100}%` }}></div>
                    </div>
                  </div>

                  {/* 4. Language & Tone */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-700">4. Language, Grammar & Third-Person Tone (15%)</span>
                      <span className="font-mono font-bold text-slate-900">{deterministicScore.languageMarks} / 4.5</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${firstPersonFlags.length > 0 ? 'bg-amber-500' : 'bg-emerald-600'}`} style={{ width: `${(deterministicScore.languageMarks / 4.5) * 100}%` }}></div>
                    </div>
                  </div>

                  {/* 5. Word Limit Adherence */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-700">5. Word Limit Adherence & Format (10%)</span>
                      <span className="font-mono font-bold text-slate-900">{deterministicScore.wordLimitMarks} / 3.0</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${isWithinBand ? 'bg-emerald-600' : 'bg-red-500'}`} style={{ width: `${(deterministicScore.wordLimitMarks / 3) * 100}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Lifted Text & Paraphrasing Audit */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Scissors className="w-4 h-4 text-purple-700" />
                    Lifted Text Audit (Runs of 6+ consecutive words from passage)
                  </h4>
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded border ${
                    liftedAudit.copiedPercentage <= 10
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : liftedAudit.copiedPercentage <= 20
                        ? 'bg-amber-50 text-amber-800 border-amber-300'
                        : 'bg-red-50 text-red-800 border-red-300'
                  }`}>
                    {liftedAudit.copiedPercentage}% Verbatim
                  </span>
                </div>

                {liftedAudit.copiedPhrases.length === 0 ? (
                  <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1.5 bg-emerald-50 p-3 rounded-lg border border-emerald-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    Excellent! No consecutive 6-word passages were copied directly. You expressed the ideas in your own words.
                  </p>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs text-amber-800 font-medium">
                      The following {liftedAudit.copiedPhrases.length} phrase(s) appear to be copied verbatim from the passage. In the real exam, try to paraphrase ideas using your own vocabulary:
                    </p>
                    <ul className="space-y-1.5">
                      {liftedAudit.copiedPhrases.map((phrase, idx) => (
                        <li key={idx} className="text-xs bg-amber-50 border border-amber-200 text-amber-900 p-2 rounded font-mono">
                          "{phrase}"
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Tone, Style & First-Person Checks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* First Person Checks */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-2">
                  <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                    First-Person & Opinion Checks
                  </h5>
                  {firstPersonFlags.length === 0 ? (
                    <p className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Zero first-person pronouns. Maintained objective third-person tone.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-xs text-amber-700 font-medium">
                        Found {firstPersonFlags.length} first-person / opinion marker(s):
                      </p>
                      <ul className="text-xs text-slate-600 space-y-0.5 list-disc list-inside">
                        {firstPersonFlags.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Direct Quotes & Sentence Stats */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-2">
                  <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                    Quotes & Sentence Structure
                  </h5>
                  <div className="text-xs space-y-1 text-slate-700">
                    <p>
                      <strong>Direct Quotations:</strong> {hasQuotes ? (
                        <span className="text-amber-700 font-bold">Detected quotes (Avoid direct quotes in précis)</span>
                      ) : (
                        <span className="text-emerald-700 font-bold">None detected (Correct)</span>
                      )}
                    </p>
                    <p>
                      <strong>Sentences:</strong> {sentenceAudit.sentenceCount} sentences (~{sentenceAudit.avgSentenceWords} words/sentence)
                    </p>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: MASTER AI EVALUATION PROMPT (Universal copy/paste for ChatGPT/Claude/DeepSeek) */}
          {activeTab === 'prompt' && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-blue-900 leading-relaxed flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-bold text-sm mb-1">Universal AI Evaluation Prompt:</strong>
                  Use this standardized master prompt to evaluate your précis using <strong>ChatGPT, Claude, Gemini, or DeepSeek</strong>. It contains the complete RBI Grade B Phase II rubric, the source passage, your written précis, and strict anti-hallucination instructions.
                </div>
              </div>

              <div className="relative">
                <div className="absolute right-3 top-3 z-10">
                  <button
                    onClick={handleCopyPrompt}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded-md flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                  >
                    {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedPrompt ? 'Copied to Clipboard!' : 'Copy Entire Prompt'}</span>
                  </button>
                </div>

                <textarea
                  readOnly
                  value={masterPrompt}
                  rows={14}
                  className="w-full bg-slate-900 text-slate-100 font-mono text-xs p-4 rounded-xl leading-relaxed border border-slate-800 focus:outline-none select-all"
                />
              </div>

              <div className="text-xs text-slate-500 font-medium">
                💡 <strong>Tip:</strong> Open ChatGPT or Claude in a new tab, paste the prompt above, and press enter. You will receive an immediate, multi-point evaluation with zero waiting or API configuration needed.
              </div>
            </div>
          )}

          {/* TAB 3: SIDE-BY-SIDE COMPARISON */}
          {activeTab === 'sideBySide' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left: Original Passage */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="font-bold text-xs text-[#1b365d] uppercase tracking-wide">
                    Reference Passage ({passageWordCount} Words)
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">Original Text</span>
                </div>
                <div className="text-xs text-slate-800 font-sans leading-relaxed max-h-[400px] overflow-y-auto whitespace-pre-wrap pr-1">
                  {passageText}
                </div>
              </div>

              {/* Right: Candidate Précis */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="font-bold text-xs text-[#1b365d] uppercase tracking-wide">
                    Your Précis ({precisWordCount} Words)
                  </span>
                  <button
                    onClick={handleCopyScript}
                    className="text-[11px] text-blue-700 hover:text-blue-900 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedScript ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedScript ? 'Copied' : 'Copy Précis'}</span>
                  </button>
                </div>
                <div className="text-xs text-slate-800 font-sans leading-relaxed max-h-[400px] overflow-y-auto whitespace-pre-wrap pr-1">
                  {precisText}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: EXAM WRITING TIPS */}
          {activeTab === 'model' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-700" />
                  Key RBI Grade B Phase II Précis Writing Principles
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <strong className="text-slate-900 block font-bold">1. The 1/3 Length Golden Rule:</strong>
                    <p className="text-slate-600 leading-relaxed">
                      Aim for approximately one-third of the passage length. For a 450-word passage, aim for ~150 words. Staying within the ±10% band guarantees zero penalty.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <strong className="text-slate-900 block font-bold">2. Strict Paraphrasing:</strong>
                    <p className="text-slate-600 leading-relaxed">
                      Never copy sentences verbatim. Combine clauses, compress wordy phrases into single adjectives, and extract underlying arguments.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <strong className="text-slate-900 block font-bold">3. Third Person & Indirect Speech:</strong>
                    <p className="text-slate-600 leading-relaxed">
                      Always write from the perspective of an objective third-party observer. Convert direct speech and quotes into reported statements.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <strong className="text-slate-900 block font-bold">4. Zero External Information:</strong>
                    <p className="text-slate-600 leading-relaxed">
                      Do not add your own opinions, recent news, or facts that are not present in the passage. A précis is purely a distillation of the provided text.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* MODAL FOOTER */}
        <div className="bg-slate-100 border-t border-slate-200 px-6 py-3 flex items-center justify-between text-xs text-slate-600 shrink-0">
          <span>Format: RBI Grade B Phase II Pattern</span>
          <button
            onClick={onClose}
            className="bg-[#1b365d] hover:bg-[#122644] text-white font-bold px-4 py-2 rounded-lg cursor-pointer transition-colors"
          >
            Done & Return to Dashboard
          </button>
        </div>

      </div>
    </div>
  );
}
