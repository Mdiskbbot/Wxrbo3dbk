/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Award,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Download,
  FileText,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Info,
  ShieldCheck,
  Check,
  X,
  FileSpreadsheet
} from 'lucide-react';
import { User, Attempt } from '../types';
import { AiEvaluation, AiEvalResult } from '../types/aiEval';
import { generateEvaluatedPDF, generateEvaluatedTextReport } from '../utils/evaluatedPdfGenerator';
import { generateAttemptPDF } from '../utils/pdfGenerator';

interface AiEvaluationUserTabProps {
  currentUser: User;
  attempts: Attempt[];
}

export default function AiEvaluationUserTab({
  currentUser,
  attempts
}: AiEvaluationUserTabProps) {
  const [accessInfo, setAccessInfo] = useState<{
    masterEnabled: boolean;
    allowed: boolean;
    monthlyQuota: number;
    usedThisPeriod: number;
    remainingQuota: number;
    periodStart: string;
    expiresAt?: string;
    minWords: number;
    maxWords: number;
    strictness: string;
  } | null>(null);

  const [candidateAttempts, setCandidateAttempts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [evaluatingAttemptId, setEvaluatingAttemptId] = useState<string | null>(null);
  const [evalProgressStep, setEvalProgressStep] = useState(0);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [selectedEvaluation, setSelectedEvaluation] = useState<AiEvaluation | null>(null);

  const progressSteps = [
    'Initializing examiner rubric & session security...',
    'Analyzing question prompt, syllabus tag & word-count bands...',
    'Verifying facts & economic data against reference library...',
    'Computing criteria scores & examiner remarks...',
    'Finalizing evaluation report & 0.25 mark calibrations...'
  ];

  const fetchAccessAndAttempts = async () => {
    setLoading(true);
    setErrorNotice(null);
    try {
      const [accRes, attRes] = await Promise.all([
        fetch('/api/ai-eval/my-access'),
        fetch('/api/ai-eval/my-attempts')
      ]);

      if (accRes.ok) {
        const accData = await accRes.json();
        setAccessInfo(accData);
      }

      if (attRes.ok) {
        const attData = await attRes.json();
        setCandidateAttempts(attData.attempts || []);
      } else if (attRes.status === 403) {
        setErrorNotice('AI Evaluation access is not active for your account.');
      }
    } catch (e: any) {
      setErrorNotice('Failed to connect to AI Evaluation service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccessAndAttempts();
  }, [currentUser.id]);

  // Simulate progress bar while evaluating
  useEffect(() => {
    let interval: any;
    if (evaluatingAttemptId) {
      setEvalProgressStep(0);
      interval = setInterval(() => {
        setEvalProgressStep(prev => (prev < progressSteps.length - 1 ? prev + 1 : prev));
      }, 4000);
    }
    return () => clearInterval(interval);
  }, [evaluatingAttemptId]);

  const handleRequestEvaluation = async (attemptId: string) => {
    if (evaluatingAttemptId) return;
    setEvaluatingAttemptId(attemptId);
    setErrorNotice(null);

    try {
      const res = await fetch('/api/ai-eval/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attemptId })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.details || 'Evaluation failed.');
      }

      if (data.evaluation) {
        setSelectedEvaluation(data.evaluation);
      }
      await fetchAccessAndAttempts();
    } catch (err: any) {
      setErrorNotice(err.message || 'Evaluation encountered an error. Quota was not deducted.');
    } finally {
      setEvaluatingAttemptId(null);
    }
  };

  const handleOpenEvaluation = async (evalId: string) => {
    try {
      const res = await fetch(`/api/ai-eval/result/${evalId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedEvaluation(data.evaluation);
      } else {
        alert('Could not load evaluation details.');
      }
    } catch (e) {
      alert('Network error loading evaluation.');
    }
  };

  const handleDownloadEvaluatedPdf = (evaluation: AiEvaluation) => {
    const origAttempt = attempts.find(a => a.id === evaluation.attemptId);
    try {
      generateEvaluatedPDF({
        evaluation,
        candidateName: currentUser.name || currentUser.username,
        originalAnswer: origAttempt?.answer
      });
    } catch (err: any) {
      console.warn('PDF export failed, downloading text report fallback:', err);
      generateEvaluatedTextReport({
        evaluation,
        candidateName: currentUser.name || currentUser.username,
        originalAnswer: origAttempt?.answer
      });
    }
  };

  const handleDownloadTextReport = (evaluation: AiEvaluation) => {
    const origAttempt = attempts.find(a => a.id === evaluation.attemptId);
    generateEvaluatedTextReport({
      evaluation,
      candidateName: currentUser.name || currentUser.username,
      originalAnswer: origAttempt?.answer
    });
  };

  const handleDownloadOriginalScriptPdf = (evaluation: AiEvaluation) => {
    const origAttempt = attempts.find(a => a.id === evaluation.attemptId);
    if (origAttempt) {
      generateAttemptPDF(origAttempt, 'clean');
    } else {
      alert('Original script record not found in session.');
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-[#E6E0FF] shadow-xs flex flex-col items-center justify-center min-h-[300px]">
        <RefreshCw className="w-8 h-8 text-[#6F7BF7] animate-spin mb-3" />
        <p className="text-sm font-bold text-[#3B3556]">Connecting to RBI AI Examiner Portal...</p>
      </div>
    );
  }

  if (!accessInfo || !accessInfo.allowed) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-[#E6E0FF] shadow-xs text-center max-w-xl mx-auto space-y-4">
        <div className="w-14 h-14 bg-[#F7F5FC] text-[#6F7BF7] rounded-full flex items-center justify-center mx-auto border border-[#E6E0FF]">
          <Sparkles className="w-7 h-7" />
        </div>
        <h3 className="font-display font-bold text-lg text-[#3B3556]">RBI AI Evaluation Portal</h3>
        <p className="text-xs text-[#7A7592] leading-relaxed">
          The RBI Grade B Phase II descriptive AI evaluation module is managed directly by the platform administrator. Access has not yet been provisioned for your account.
        </p>
        <div className="bg-[#F7F5FC] p-3 rounded-2xl text-xs text-[#7A7592] border border-[#F1EDF7]">
          <span>To request access or AI evaluation quotas, please contact your faculty or platform administrator.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. TOP HEADER & QUOTA CARD */}
      <div className="bg-gradient-to-br from-[#3B3556] to-[#2A2540] text-white rounded-3xl p-5 sm:p-7 shadow-lg relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="bg-[#6F7BF7] text-white text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full font-bold">
                RBI Grade B Phase II
              </span>
              <span className="text-xs text-white/70">Examiner Standard</span>
            </div>
            <h2 className="font-display font-bold text-xl sm:text-2xl text-white">
              AI Descriptive Evaluation
            </h2>
            <p className="text-xs text-white/80 max-w-xl leading-relaxed">
              Official RBI/NABARD marking framework with deterministic word-limit auditing, fact verification, 0.25-mark precision scoring, and evaluators' value-adds.
            </p>
          </div>

          {/* Quota Badge */}
          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 shrink-0 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center text-[#6F7BF7] shrink-0">
              <Sparkles className="w-6 h-6 text-yellow-300" />
            </div>
            <div>
              <div className="text-[10px] uppercase font-mono tracking-wider text-white/70 font-semibold">
                Monthly Quota Remaining
              </div>
              <div className="text-2xl font-display font-bold text-white flex items-baseline gap-1.5">
                <span>{accessInfo.remainingQuota}</span>
                <span className="text-xs font-normal text-white/60">/ {accessInfo.monthlyQuota} available</span>
              </div>
              <div className="text-[10px] text-white/60 mt-0.5">
                Used: {accessInfo.usedThisPeriod} • Resets 1st of month (IST)
              </div>
            </div>
          </div>
        </div>

        {/* Diagnostic Disclaimer Banner */}
        <div className="mt-4 pt-3 border-t border-white/10 flex items-start gap-2 text-[11px] text-white/70 leading-normal">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#6F7BF7]" />
          <span>
            Calibrated against the official RBI Grade B Phase II examination standard. Word limits are verified on the server, factual claims are verified against the central reference repository, and evaluations are delivered as a dedicated Evaluated PDF.
          </span>
        </div>
      </div>

      {errorNotice && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-2xl text-xs flex items-center gap-2 animate-in fade-in">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorNotice}</span>
          <button onClick={() => setErrorNotice(null)} className="ml-auto text-rose-600 font-bold">Dismiss</button>
        </div>
      )}

      {/* 2. PROGRESS CARD (When an evaluation is running) */}
      {evaluatingAttemptId && (
        <div className="bg-white rounded-3xl p-6 border-2 border-[#6F7BF7] shadow-md animate-in fade-in duration-200 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-[#6F7BF7] animate-spin" />
              <h4 className="font-bold text-sm text-[#3B3556]">AI Examiner Evaluating Your Script...</h4>
            </div>
            <span className="text-[11px] font-mono text-[#6F7BF7] font-bold">
              Step {evalProgressStep + 1} of {progressSteps.length}
            </span>
          </div>

          <div className="w-full bg-[#F7F5FC] rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-[#6F7BF7] h-full transition-all duration-500 rounded-full"
              style={{ width: `${((evalProgressStep + 1) / progressSteps.length) * 100}%` }}
            />
          </div>

          <div className="text-xs text-[#7A7592] italic flex items-center gap-1.5">
            <span>&bull;</span>
            <span>{progressSteps[evalProgressStep]}</span>
          </div>
        </div>
      )}

      {/* 3. EVALUATION RESULT MODAL / VIEWER */}
      {selectedEvaluation && selectedEvaluation.resultJson && (
        <div className="bg-white rounded-3xl p-5 sm:p-7 border-2 border-[#6F7BF7] shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F1EDF7] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-[#E6E0FF] text-[#6F7BF7] text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase">
                  {selectedEvaluation.tag || 'ESI'} Evaluation
                </span>
                <span className="text-xs text-[#7A7592]">{new Date(selectedEvaluation.completedAt || selectedEvaluation.createdAt).toLocaleDateString()}</span>
              </div>
              <h3 className="font-display font-bold text-lg text-[#3B3556] mt-1">
                Examiner Evaluation Report
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleDownloadEvaluatedPdf(selectedEvaluation)}
                className="bg-[#6F7BF7] hover:bg-[#5C67ED] text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Evaluated PDF</span>
              </button>

              <button
                onClick={() => handleDownloadTextReport(selectedEvaluation)}
                className="bg-[#F7F5FC] hover:bg-[#E6E0FF] text-[#3B3556] text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 border border-[#E6E0FF] cursor-pointer"
                title="Download plain-text report fallback"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Text Report</span>
              </button>

              <button
                onClick={() => handleDownloadOriginalScriptPdf(selectedEvaluation)}
                className="bg-[#F7F5FC] hover:bg-[#E6E0FF] text-[#3B3556] text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 border border-[#E6E0FF] cursor-pointer"
                title="Download original unannotated script"
              >
                <span>Original Answer PDF</span>
              </button>

              <button
                onClick={() => setSelectedEvaluation(null)}
                className="text-[#7A7592] hover:text-[#3B3556] p-2 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Prompt */}
          <div className="bg-[#F7F5FC] p-4 rounded-2xl border border-[#F1EDF7] space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#7A7592] font-bold">
              Prompt ({selectedEvaluation.marks} Marks • {selectedEvaluation.wordCount} Words)
            </span>
            <p className="text-xs font-medium text-[#3B3556]">{selectedEvaluation.question}</p>
          </div>

          {/* Score Banner */}
          <div className="bg-[#EBF3FF] border border-[#BFDBFE] p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-[#1D4ED8] font-bold tracking-wider">
                Total Awarded Score
              </span>
              <div className="text-3xl font-display font-bold text-[#1E40AF] flex items-baseline gap-2">
                <span>{selectedEvaluation.resultJson.totalAwarded}</span>
                <span className="text-base font-normal text-[#3B82F6]">/ {selectedEvaluation.resultJson.maxMarks}</span>
                <span className="text-xs font-semibold text-[#1D4ED8]">({selectedEvaluation.resultJson.percentage}%)</span>
              </div>
            </div>

            <div className="bg-white/80 border border-[#93C5FD] px-4 py-2 rounded-xl">
              <span className="text-[10px] uppercase font-mono text-[#1E40AF] block font-bold">Performance Band</span>
              <span className="text-xs font-bold text-[#1E3A8A]">{selectedEvaluation.resultJson.gradeBand}</span>
            </div>
          </div>

          {/* Criteria Breakdown */}
          <div className="space-y-3">
            <h4 className="font-bold text-xs uppercase tracking-wider text-[#3B3556] font-mono">
              Sectional Criteria Breakdown
            </h4>
            <div className="border border-[#F1EDF7] rounded-2xl overflow-hidden divide-y divide-[#F1EDF7] text-xs">
              {selectedEvaluation.resultJson.criteriaScores.map(c => (
                <div key={c.criterionId} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#FDFCFE]">
                  <div className="space-y-0.5 max-w-xl">
                    <span className="font-bold text-[#3B3556] block">{c.name}</span>
                    <p className="text-[11px] text-[#7A7592]">{c.remarks}</p>
                  </div>
                  <div className="font-mono font-bold text-right shrink-0">
                    <span className="text-sm text-[#6F7BF7]">{c.awardedMarks}</span>
                    <span className="text-[#7A7592] text-xs"> / {c.maxMarks}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Examiner Overall Remarks */}
          <div className="space-y-2">
            <h4 className="font-bold text-xs uppercase tracking-wider text-[#3B3556] font-mono">
              Examiner Overall Remarks
            </h4>
            <div className="bg-[#FAF8FF] p-4 rounded-2xl border border-[#E6E0FF] text-xs text-[#3B3556] leading-relaxed whitespace-pre-wrap">
              {selectedEvaluation.resultJson.overallRemarks}
            </div>
          </div>

          {/* Question Coverage */}
          {selectedEvaluation.resultJson.questionCoverage && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl space-y-2 text-xs">
                <span className="font-bold text-emerald-900 block font-mono uppercase text-[11px]">
                  ✓ Subparts Addressed
                </span>
                <ul className="space-y-1 text-emerald-800 list-disc list-inside">
                  {selectedEvaluation.resultJson.questionCoverage.answeredParts?.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl space-y-2 text-xs">
                <span className="font-bold text-rose-900 block font-mono uppercase text-[11px]">
                  ⚠ Dimensions Missed
                </span>
                <ul className="space-y-1 text-rose-800 list-disc list-inside">
                  {selectedEvaluation.resultJson.questionCoverage.missedParts?.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Fact Audit */}
          {selectedEvaluation.resultJson.factAudit && selectedEvaluation.resultJson.factAudit.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-[#3B3556] font-mono">
                Fact &amp; Economic Data Audit
              </h4>
              <div className="space-y-2">
                {selectedEvaluation.resultJson.factAudit.map((f, i) => (
                  <div key={i} className={`p-3 rounded-2xl border text-xs space-y-1 ${f.isAccurate ? 'bg-emerald-50/70 border-emerald-200' : 'bg-rose-50/70 border-rose-200'}`}>
                    <div className="flex items-center gap-1.5 font-bold font-mono text-[10px]">
                      {f.isAccurate ? (
                        <span className="text-emerald-700">✓ VERIFIED FACT</span>
                      ) : (
                        <span className="text-rose-700">⚠ CORRECTION REQUIRED</span>
                      )}
                    </div>
                    <div className="italic text-[#3B3556]">"{f.quoteFromAnswer}"</div>
                    <div className={`text-[11px] ${f.isAccurate ? 'text-emerald-900' : 'text-rose-900'}`}>
                      {f.correctionOrNote}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Value Adds */}
          {selectedEvaluation.resultJson.missedValueAdds && selectedEvaluation.resultJson.missedValueAdds.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl space-y-2 text-xs">
              <span className="font-bold text-amber-900 block font-mono uppercase text-[11px]">
                High-Yield Value Adds (Committees, Reports &amp; Data)
              </span>
              <ul className="space-y-1 text-amber-900 list-disc list-inside">
                {selectedEvaluation.resultJson.missedValueAdds.map((v, i) => (
                  <li key={i}>{v}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Strengths & Improvements */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#F0FDF4] border border-[#BBF7D0] p-4 rounded-2xl space-y-2 text-xs">
              <span className="font-bold text-[#166534] block font-mono uppercase text-[11px]">Key Strengths</span>
              <ol className="space-y-1 text-[#14532D] list-decimal list-inside">
                {selectedEvaluation.resultJson.topStrengths?.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>

            <div className="bg-[#FFF7ED] border border-[#FED7AA] p-4 rounded-2xl space-y-2 text-xs">
              <span className="font-bold text-[#C2410C] block font-mono uppercase text-[11px]">Priority Improvements</span>
              <ol className="space-y-1 text-[#7C2D12] list-decimal list-inside">
                {selectedEvaluation.resultJson.topImprovements?.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* 4. CANDIDATE ATTEMPTS LIST */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-[#E6E0FF] shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#F1EDF7] pb-3">
          <h3 className="font-display font-bold text-base text-[#3B3556]">
            Your Practice Scripts Available for Evaluation
          </h3>
          <span className="text-xs font-mono text-[#7A7592]">
            {candidateAttempts.length} scripts recorded
          </span>
        </div>

        {candidateAttempts.length === 0 ? (
          <div className="text-center py-10 space-y-2 text-[#7A7592]">
            <FileText className="w-8 h-8 mx-auto text-[#6F7BF7]/60" />
            <p className="text-xs font-bold text-[#3B3556]">No practice answers submitted yet.</p>
            <p className="text-[11px]">Write and submit a descriptive answer in the Practice Terminal to request evaluation.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {candidateAttempts.map((att: any) => {
              const hasEval = Boolean(att.evaluation && att.evaluation.status === 'done');
              const isRunning = evaluatingAttemptId === att.id;

              return (
                <div
                  key={att.id}
                  className="p-4 rounded-2xl border border-[#F1EDF7] hover:border-[#E6E0FF] transition-all bg-[#FAF9FD]/50 hover:bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 max-w-xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="bg-[#E6E0FF] text-[#6F7BF7] text-[10px] font-mono font-bold px-2 py-0.5 rounded-full">
                        {att.tag || 'ESI'}
                      </span>
                      <span className="text-[10px] font-mono text-[#7A7592]">
                        {att.marks} Marks • {att.wordCount} words
                      </span>
                      <span className="text-[10px] text-[#7A7592]">
                        {new Date(att.submittedAt).toLocaleDateString()}
                      </span>
                      {att.isPrecis && (
                        <span className="bg-[#FFE3D3] text-[#FF8E72] text-[9px] font-mono font-bold px-1.5 py-0.2 rounded-full">
                          Précis
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-[#3B3556] line-clamp-2">
                      {att.question}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {hasEval ? (
                      <div className="flex items-center gap-2">
                        <div className="text-right mr-1 hidden sm:block">
                          <div className="text-xs font-display font-bold text-[#6F7BF7]">
                            {att.evaluation.scores?.totalAwarded} / {att.marks}
                          </div>
                          <div className="text-[10px] text-[#7A7592]">
                            {att.evaluation.scores?.gradeBand?.split(' ')[0]}
                          </div>
                        </div>
                        <button
                          onClick={() => handleOpenEvaluation(att.evaluation.id)}
                          className="bg-[#E6E0FF] hover:bg-[#D9D1FC] text-[#3B3556] text-xs font-bold px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
                        >
                          View Report
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleRequestEvaluation(att.id)}
                        disabled={isRunning || Boolean(evaluatingAttemptId)}
                        className={`text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-xs cursor-pointer ${
                          isRunning
                            ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                            : 'bg-[#6F7BF7] hover:bg-[#5C67ED] text-white active:scale-95'
                        }`}
                      >
                        {isRunning ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Evaluating...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Evaluate Answer</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
