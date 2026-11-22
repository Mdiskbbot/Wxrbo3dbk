/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
  Clock, 
  CheckSquare, 
  User, 
  AlertTriangle, 
  Save, 
  RotateCcw,
  ShieldAlert, 
  HelpCircle,
  Maximize2,
  Minimize2,
  CheckCircle2,
  XCircle,
  HelpCircle as QuestionIcon,
  ChevronRight,
  ChevronLeft,
  X,
  FileText,
  Award,
  ArrowRight
} from 'lucide-react';
import BrandLogo from '../BrandLogo';
import { TestQuestion, MCQAttempt } from '../../types/testSeries';

interface MCQExamEngineProps {
  testId: string;
  testTitle: string;
  durationMinutes: number;
  totalMarks: number;
  negativeMarking: number;
  candidateName: string;
  userId: string;
  attemptId: string;
  startedAt: string;
  initialAnswers: Record<string, string>;
  initialMarkedForReview: Record<string, boolean>;
  questions: TestQuestion[];
  instructions?: string;
  onExit: () => void;
  onSubmitComplete: (result: { attempt: MCQAttempt; revealAllowed: boolean; questions: any }) => void;
}

export default function MCQExamEngine({
  testId,
  testTitle,
  durationMinutes,
  totalMarks,
  negativeMarking,
  candidateName,
  userId,
  attemptId,
  startedAt,
  initialAnswers = {},
  initialMarkedForReview = {},
  questions = [],
  instructions,
  onExit,
  onSubmitComplete
}: MCQExamEngineProps) {
  
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers);
  const [markedForReview, setMarkedForReview] = useState<Record<string, boolean>>(initialMarkedForReview);
  
  // Track visited questions
  const [visited, setVisited] = useState<Record<string, boolean>>(() => {
    const v: Record<string, boolean> = {};
    if (questions.length > 0) {
      v[questions[0].id] = true;
    }
    return v;
  });

  const [isPaletteOpen, setIsPaletteOpen] = useState(true);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState<'saved' | 'saving' | 'offline'>('saved');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Scorecard modal state after submission
  const [scorecardData, setScorecardData] = useState<{
    attempt: MCQAttempt;
    revealAllowed: boolean;
    questions: any;
  } | null>(null);

  // Review mode state (reviewing after submit)
  const [isReviewMode, setIsReviewMode] = useState(false);

  // Server-synchronized countdown timer
  const totalSeconds = durationMinutes * 60;
  const calculateRemainingSeconds = useCallback(() => {
    const startMs = new Date(startedAt).getTime();
    const nowMs = Date.now();
    const elapsed = Math.floor((nowMs - startMs) / 1000);
    return Math.max(0, totalSeconds - elapsed);
  }, [startedAt, totalSeconds]);

  const [remainingSeconds, setRemainingSeconds] = useState<number>(calculateRemainingSeconds);
  const isAutoSubmittingRef = useRef(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  // Timer interval
  useEffect(() => {
    if (scorecardData || isReviewMode) return;

    const timer = setInterval(() => {
      const rem = calculateRemainingSeconds();
      setRemainingSeconds(rem);

      if (rem <= 0 && !isAutoSubmittingRef.current) {
        isAutoSubmittingRef.current = true;
        clearInterval(timer);
        handleFinalSubmit(true);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [calculateRemainingSeconds, scorecardData, isReviewMode]);

  // Mark current question as visited
  useEffect(() => {
    const currQ = questions[currentQuestionIndex];
    if (currQ && !visited[currQ.id]) {
      setVisited(prev => ({ ...prev, [currQ.id]: true }));
    }
  }, [currentQuestionIndex, questions, visited]);

  // Periodic autosave every 5 seconds
  const answersRef = useRef(answers);
  const markedRef = useRef(markedForReview);
  useEffect(() => { answersRef.current = answers; }, [answers]);
  useEffect(() => { markedRef.current = markedForReview; }, [markedForReview]);

  const performAutosave = useCallback(async () => {
    if (scorecardData || isReviewMode) return;
    try {
      setAutosaveStatus('saving');
      const res = await fetch(`/api/test-series/tests/${testId}/answers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId
        },
        body: JSON.stringify({
          attemptId,
          answers: answersRef.current,
          markedForReview: markedRef.current
        })
      });
      if (res.ok) {
        setAutosaveStatus('saved');
      } else {
        setAutosaveStatus('offline');
      }
    } catch {
      setAutosaveStatus('offline');
    }
  }, [testId, userId, attemptId, scorecardData, isReviewMode]);

  useEffect(() => {
    const interval = setInterval(performAutosave, 5000);
    return () => clearInterval(interval);
  }, [performAutosave]);

  // Handle Option Select
  const handleSelectOption = (questionId: string, optionId: string) => {
    if (isReviewMode) return;
    setAnswers(prev => ({ ...prev, [questionId]: optionId }));
  };

  // Clear Response for current question
  const handleClearResponse = () => {
    const currQ = questions[currentQuestionIndex];
    if (!currQ) return;
    setAnswers(prev => {
      const copy = { ...prev };
      delete copy[currQ.id];
      return copy;
    });
    setMarkedForReview(prev => {
      const copy = { ...prev };
      delete copy[currQ.id];
      return copy;
    });
    showToast('Response cleared');
  };

  // Mark for Review & Next
  const handleMarkForReviewAndNext = () => {
    const currQ = questions[currentQuestionIndex];
    if (currQ) {
      setMarkedForReview(prev => ({ ...prev, [currQ.id]: true }));
    }
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  // Save & Next
  const handleSaveAndNext = () => {
    const currQ = questions[currentQuestionIndex];
    if (currQ && markedForReview[currQ.id]) {
      // Unmark review when explicitly saved and advanced
      setMarkedForReview(prev => {
        const copy = { ...prev };
        delete copy[currQ.id];
        return copy;
      });
    }
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  // Final Submit Action
  const handleFinalSubmit = async (isAuto = false) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setShowSubmitModal(false);

    try {
      const res = await fetch(`/api/test-series/tests/${testId}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId
        },
        body: JSON.stringify({
          attemptId,
          answers,
          markedForReview
        })
      });

      if (res.ok) {
        const data = await res.json();
        setScorecardData(data);
        onSubmitComplete(data);
      } else {
        const err = await res.json().catch(() => ({}));
        alert(`Error submitting test: ${err.error || 'Server submission failed'}`);
        setIsSubmitting(false);
      }
    } catch (e: any) {
      alert(`Network error during test submission: ${e.message}`);
      setIsSubmitting(false);
    }
  };

  // Status calculation for each question
  const getQuestionPaletteState = (q: TestQuestion) => {
    const hasAnswer = !!answers[q.id];
    const isMarked = !!markedForReview[q.id];
    const isVis = !!visited[q.id];

    if (isMarked && hasAnswer) return 'answered_and_marked';
    if (isMarked) return 'marked';
    if (hasAnswer) return 'answered';
    if (isVis) return 'not_answered';
    return 'not_visited';
  };

  // Counts for summary modal & palette legend
  const stats = useMemo(() => {
    let answered = 0;
    let notAnswered = 0;
    let marked = 0;
    let answeredAndMarked = 0;
    let notVisited = 0;

    questions.forEach(q => {
      const s = getQuestionPaletteState(q);
      if (s === 'answered') answered++;
      else if (s === 'not_answered') notAnswered++;
      else if (s === 'marked') marked++;
      else if (s === 'answered_and_marked') answeredAndMarked++;
      else notVisited++;
    });

    return {
      answered,
      notAnswered,
      marked,
      answeredAndMarked,
      notVisited,
      totalAnswered: answered + answeredAndMarked
    };
  }, [questions, answers, markedForReview, visited]);

  const currentQ = questions[currentQuestionIndex];

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Review mode questions (with solutions)
  const reviewQuestions = scorecardData?.questions || questions;

  return (
    <div id="mcq-exam-engine" className="min-h-screen md:h-screen md:max-h-screen md:overflow-hidden bg-[#F4F6F9] text-slate-900 font-sans flex flex-col justify-between select-none">
      
      {/* 1. TOP HEADER BANNER */}
      <header className="bg-[#1b365d] text-white border-b-2 border-[#0d1d35] px-3 sm:px-5 py-2.5 flex items-center justify-between shadow-xs shrink-0">
        
        {/* Left: Branding & Test Title */}
        <div className="flex items-center gap-3 truncate">
          <BrandLogo variant="dark" size="sm" showSubtitle={false} />
          <div className="hidden md:block h-6 w-px bg-slate-600/60"></div>
          <div className="bg-[#0f2342] text-amber-300 border border-amber-400/30 px-2 py-0.5 rounded-xs text-[10px] font-black uppercase font-mono flex items-center gap-1 shrink-0">
            <ShieldAlert className="w-3 h-3 text-amber-400" /> CBT MCQ
          </div>
          <div className="truncate">
            <h1 className="font-bold text-xs sm:text-sm tracking-tight text-white uppercase truncate">
              {testTitle}
            </h1>
            <p className="text-[10px] text-slate-300 font-mono mt-0.5 hidden sm:block">
              Total Marks: <span className="text-amber-200 font-semibold">{totalMarks} M</span> | Negative: <span className="text-rose-300 font-semibold">-{negativeMarking} M</span>
            </p>
          </div>
        </div>

        {/* Right: Candidate Pill & Countdown Timer */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          
          {/* Candidate Name */}
          <div className="hidden lg:flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full border border-white/15 text-xs text-white">
            <User className="w-3.5 h-3.5 text-amber-300" />
            <span className="font-medium max-w-[120px] truncate">{candidateName}</span>
          </div>

          {/* Autosave Status Indicator */}
          {!isReviewMode && !scorecardData && (
            <div className="hidden sm:flex items-center gap-1 text-[11px] font-mono text-slate-300">
              <span className={`w-2 h-2 rounded-full ${
                autosaveStatus === 'saving' ? 'bg-amber-400 animate-pulse' :
                autosaveStatus === 'saved' ? 'bg-emerald-400' : 'bg-rose-400'
              }`} />
              <span className="text-[10px]">{autosaveStatus === 'saving' ? 'Saving...' : 'Autosaved'}</span>
            </div>
          )}

          {/* Time Remaining Clock */}
          {!isReviewMode && !scorecardData ? (
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-md font-mono text-xs sm:text-sm font-bold border ${
              remainingSeconds <= 120 
                ? 'bg-rose-950/80 text-rose-300 border-rose-500 animate-pulse' 
                : 'bg-[#0f2342] text-amber-300 border-amber-400/40'
            }`}>
              <Clock className="w-4 h-4 text-amber-400" />
              <span>{formatTimer(remainingSeconds)}</span>
            </div>
          ) : (
            <div className="bg-emerald-900/60 text-emerald-200 border border-emerald-400/30 px-3 py-1 rounded-md text-xs font-mono font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Test Completed
            </div>
          )}

          {/* Mobile Palette Toggle */}
          <button
            type="button"
            onClick={() => setIsPaletteOpen(!isPaletteOpen)}
            className="md:hidden p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-md transition-colors cursor-pointer"
            aria-label="Toggle Question Palette"
          >
            <CheckSquare className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-4 py-2 rounded-full text-xs font-semibold shadow-xl border border-slate-700 animate-in fade-in slide-in-from-top duration-150">
          {toastMessage}
        </div>
      )}

      {/* 2. MAIN EXAM BODY (Question Workspace + Right Palette) */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden relative">
        
        {/* Left: Active Question Canvas */}
        <main className="flex-1 min-w-0 flex flex-col justify-between overflow-y-auto p-4 sm:p-6 bg-white border-r border-slate-200">
          {currentQ ? (
            <div className="max-w-4xl w-full mx-auto space-y-6">
              
              {/* Question Header strip */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-base sm:text-lg text-[#1b365d]">
                    Question {currentQuestionIndex + 1}
                  </span>
                  <span className="text-xs text-slate-400">of {questions.length}</span>
                  {currentQ.sectionTag && (
                    <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-slate-200">
                      {currentQ.sectionTag}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs font-mono font-semibold">
                  <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    +{currentQ.marks || 1} M
                  </span>
                  <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                    -{negativeMarking} M
                  </span>
                </div>
              </div>

              {/* Question Text */}
              <div className="text-slate-800 text-sm sm:text-base leading-relaxed font-medium">
                {currentQ.questionText}
              </div>

              {/* Optional Question Image */}
              {currentQ.imageUrl && (
                <div className="my-3 rounded-lg overflow-hidden border border-slate-200 max-w-lg">
                  <img src={currentQ.imageUrl} alt="Question Diagram" className="w-full object-contain max-h-72" />
                </div>
              )}

              {/* Options List */}
              <div className="space-y-3 pt-2">
                {(currentQ.options || []).map((opt, oIdx) => {
                  const letter = String.fromCharCode(65 + oIdx);
                  const isSelected = answers[currentQ.id] === opt.id;
                  
                  // Solution review annotations
                  const isCorrectAnswer = scorecardData?.revealAllowed && opt.id === (currentQ as any).correctOption;
                  const isUserChosen = isSelected;
                  const isWrongChoice = scorecardData?.revealAllowed && isUserChosen && !isCorrectAnswer;

                  return (
                    <label
                      key={opt.id}
                      onClick={() => !isReviewMode && handleSelectOption(currentQ.id, opt.id)}
                      className={`flex items-start gap-3.5 p-3.5 sm:p-4 rounded-xl border-2 transition-all cursor-pointer ${
                        isWrongChoice
                          ? 'bg-rose-50 border-rose-500 text-rose-950'
                          : isCorrectAnswer
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold'
                          : isSelected
                          ? 'bg-indigo-50/80 border-[#1b365d] text-[#1b365d] shadow-xs'
                          : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${
                        isWrongChoice
                          ? 'bg-rose-600 text-white'
                          : isCorrectAnswer
                          ? 'bg-emerald-600 text-white'
                          : isSelected
                          ? 'bg-[#1b365d] text-white'
                          : 'bg-slate-100 text-slate-600 border border-slate-300'
                      }`}>
                        {letter}
                      </div>

                      <div className="flex-1 text-xs sm:text-sm pt-0.5 leading-relaxed">
                        {opt.text}
                      </div>

                      {isCorrectAnswer && (
                        <span className="text-emerald-700 text-xs font-bold font-mono shrink-0 flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" /> Correct
                        </span>
                      )}
                      {isWrongChoice && (
                        <span className="text-rose-700 text-xs font-bold font-mono shrink-0 flex items-center gap-1">
                          <XCircle className="w-4 h-4" /> Your choice
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>

              {/* Solution & Explanation Box (if revealed) */}
              {scorecardData?.revealAllowed && (currentQ as any).explanation && (
                <div className="mt-6 p-4 bg-amber-50/80 rounded-xl border border-amber-200/90 text-xs sm:text-sm text-slate-800 space-y-1.5 animate-in fade-in">
                  <div className="font-bold text-amber-900 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-amber-700" /> Detailed Solution &amp; Conceptual Basis:
                  </div>
                  <p className="leading-relaxed text-slate-700">
                    {(currentQ as any).explanation}
                  </p>
                </div>
              )}

            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-400">
              No questions found.
            </div>
          )}

          {/* Question Navigation Footer */}
          <div className="max-w-4xl w-full mx-auto pt-6 border-t border-slate-200 mt-6 flex flex-wrap items-center justify-between gap-3">
            
            {/* Left buttons: Clear response & Mark for review */}
            {!isReviewMode && !scorecardData ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearResponse}
                  disabled={!answers[currentQ?.id || '']}
                  className="px-3 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Clear Response
                </button>

                <button
                  type="button"
                  onClick={handleMarkForReviewAndNext}
                  className="px-3.5 py-2 text-xs font-bold text-purple-700 hover:text-purple-800 bg-purple-50 hover:bg-purple-100 rounded-lg border border-purple-200 transition-colors cursor-pointer"
                >
                  Mark for Review &amp; Next
                </button>
              </div>
            ) : (
              <div className="text-xs text-slate-500 font-mono">
                Reviewing Question {currentQuestionIndex + 1} of {questions.length}
              </div>
            )}

            {/* Right buttons: Prev, Save & Next, Final Submit */}
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
                disabled={currentQuestionIndex === 0}
                className="px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>

              {!isReviewMode && !scorecardData ? (
                <>
                  <button
                    type="button"
                    onClick={handleSaveAndNext}
                    className="px-4 py-2 text-xs font-bold text-white bg-[#1b365d] hover:bg-[#132742] rounded-lg transition-all shadow-xs cursor-pointer flex items-center gap-1"
                  >
                    Save &amp; Next <ChevronRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowSubmitModal(true)}
                    className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-all shadow-xs cursor-pointer"
                  >
                    Submit Test
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setCurrentQuestionIndex(prev => Math.min(questions.length - 1, prev + 1))}
                  disabled={currentQuestionIndex === questions.length - 1}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1b365d] hover:bg-[#132742] rounded-lg transition-all shadow-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </main>

        {/* Right: Question Palette Drawer / Sidebar */}
        <aside className={`${
          isPaletteOpen ? 'block' : 'hidden md:block'
        } w-full md:w-80 lg:w-96 bg-[#F8FAFC] border-t md:border-t-0 border-l border-slate-200 flex flex-col justify-between shrink-0`}>
          
          <div className="p-4 space-y-4 overflow-y-auto">
            {/* Palette Header */}
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="font-bold text-xs uppercase text-slate-700 font-mono tracking-wider">
                Question Palette
              </span>
              <span className="text-xs text-slate-500 font-mono">
                {stats.totalAnswered} / {questions.length} Answered
              </span>
            </div>

            {/* Legend Matrix */}
            <div className="grid grid-cols-2 gap-2 text-[11px] font-medium text-slate-600">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-md bg-emerald-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                  {stats.answered}
                </span>
                <span>Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-md bg-rose-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                  {stats.notAnswered}
                </span>
                <span>Not Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-md bg-purple-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                  {stats.marked}
                </span>
                <span>Marked</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-md bg-purple-600 text-white font-bold text-[10px] flex items-center justify-center relative shrink-0">
                  {stats.answeredAndMarked}
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-white" />
                </span>
                <span>Ans &amp; Marked</span>
              </div>
              <div className="flex items-center gap-2 col-span-2">
                <span className="w-5 h-5 rounded-md bg-slate-200 text-slate-600 font-bold text-[10px] flex items-center justify-center shrink-0">
                  {stats.notVisited}
                </span>
                <span>Not Visited</span>
              </div>
            </div>

            {/* Questions Grid */}
            <div className="pt-2">
              <div className="text-[10px] font-bold uppercase text-slate-400 font-mono mb-2">
                Questions:
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-5 gap-2 max-h-72 overflow-y-auto p-1">
                {questions.map((q, idx) => {
                  const state = getQuestionPaletteState(q);
                  const isCurrent = idx === currentQuestionIndex;

                  let bgClass = 'bg-slate-200 text-slate-700 hover:bg-slate-300';
                  let badgeDot = false;

                  if (state === 'answered') {
                    bgClass = 'bg-emerald-600 text-white hover:bg-emerald-700';
                  } else if (state === 'not_answered') {
                    bgClass = 'bg-rose-600 text-white hover:bg-rose-700';
                  } else if (state === 'marked') {
                    bgClass = 'bg-purple-600 text-white hover:bg-purple-700';
                  } else if (state === 'answered_and_marked') {
                    bgClass = 'bg-purple-600 text-white hover:bg-purple-700';
                    badgeDot = true;
                  }

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentQuestionIndex(idx)}
                      className={`h-9 rounded-lg font-bold text-xs flex items-center justify-center relative transition-transform cursor-pointer ${bgClass} ${
                        isCurrent ? 'ring-2 ring-offset-2 ring-slate-900 scale-105 shadow-sm' : ''
                      }`}
                    >
                      {idx + 1}
                      {badgeDot && (
                        <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-white" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Palette Actions */}
          <div className="p-4 border-t border-slate-200 bg-white space-y-2">
            {!isReviewMode && !scorecardData ? (
              <button
                type="button"
                onClick={() => setShowSubmitModal(true)}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer text-center block"
              >
                Submit Exam
              </button>
            ) : (
              <button
                type="button"
                onClick={onExit}
                className="w-full py-2.5 px-4 bg-[#1b365d] hover:bg-[#132742] text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer text-center block"
              >
                Exit to Test Series
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* 3. CONFIRMATION MODAL BEFORE SUBMIT */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
                <CheckSquare className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900">Confirm Exam Submission</h3>
              <p className="text-xs text-slate-500">
                Are you sure you want to finalize your exam answers? You cannot change your responses once submitted.
              </p>
            </div>

            {/* Summary statistics table */}
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 text-xs space-y-2">
              <div className="flex justify-between text-slate-600">
                <span>Total Questions:</span>
                <span className="font-bold text-slate-900">{questions.length}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Answered:</span>
                <span className="font-bold">{stats.totalAnswered}</span>
              </div>
              <div className="flex justify-between text-rose-700">
                <span>Not Answered / Skipped:</span>
                <span className="font-bold">{stats.notAnswered + stats.notVisited}</span>
              </div>
              <div className="flex justify-between text-purple-700">
                <span>Marked for Review:</span>
                <span className="font-bold">{stats.marked + stats.answeredAndMarked}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Return to Test
              </button>
              <button
                type="button"
                onClick={() => handleFinalSubmit(false)}
                disabled={isSubmitting}
                className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-xs disabled:opacity-50"
              >
                {isSubmitting ? 'Evaluating...' : 'Yes, Submit Test'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. POST-SUBMISSION SCORECARD MODAL */}
      {scorecardData && !isReviewMode && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 animate-in fade-in zoom-in-95">
            
            <div className="text-center space-y-2">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 shadow-xs">
                <Award className="w-8 h-8" />
              </div>
              <h2 className="text-xl sm:text-2xl font-bold font-display text-slate-900">
                Test Completed!
              </h2>
              <p className="text-xs text-slate-500">
                {scorecardData.attempt.status === 'auto_submitted' 
                  ? 'Time expired. Test auto-submitted and graded by server engine.' 
                  : 'Your answers were successfully evaluated by the CBT scoring engine.'}
              </p>
            </div>

            {/* Scorecard Hero */}
            <div className="bg-gradient-to-br from-[#1b365d] to-[#0f2342] text-white rounded-2xl p-6 text-center space-y-1 shadow-md">
              <div className="text-xs uppercase tracking-wider text-amber-300 font-mono font-bold">
                Your Final Score
              </div>
              <div className="text-4xl sm:text-5xl font-black font-display tracking-tight text-white">
                {scorecardData.attempt.score} <span className="text-xl font-normal text-slate-300">/ {totalMarks}</span>
              </div>
              <div className="text-xs text-slate-300 pt-1">
                Accuracy: <span className="text-amber-200 font-bold">{scorecardData.attempt.percentage}%</span>
              </div>
            </div>

            {/* Breakdown Cards */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                <div className="text-lg font-bold text-emerald-700">{scorecardData.attempt.correctCount}</div>
                <div className="text-[10px] text-emerald-800 font-semibold uppercase">Correct</div>
              </div>
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3">
                <div className="text-lg font-bold text-rose-700">{scorecardData.attempt.wrongCount}</div>
                <div className="text-[10px] text-rose-800 font-semibold uppercase">Wrong (-{negativeMarking}M)</div>
              </div>
              <div className="bg-slate-100 border border-slate-200 rounded-xl p-3">
                <div className="text-lg font-bold text-slate-700">{scorecardData.attempt.unattemptedCount}</div>
                <div className="text-[10px] text-slate-600 font-semibold uppercase">Unattempted</div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="space-y-2 pt-2">
              {scorecardData.revealAllowed ? (
                <button
                  type="button"
                  onClick={() => setIsReviewMode(true)}
                  className="w-full py-3 px-4 bg-[#1b365d] hover:bg-[#132742] text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>Review Answers &amp; Solutions</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 text-center">
                  Detailed answer key will be revealed once the scheduled exam window closes.
                </div>
              )}

              <button
                type="button"
                onClick={onExit}
                className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer text-center block"
              >
                Back to Test Series
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
