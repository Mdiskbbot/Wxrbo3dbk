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
  Lock,
  ShieldAlert,
  HelpCircle,
  Maximize2,
  Minimize2,
  BookOpen,
  Type,
  AlignLeft,
  Columns
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import ExamAmbiencePlayer from './ExamAmbiencePlayer';
import { countWords, calculatePrecisLimits, analyzeLiftedText } from '../utils/wordCounter';
import { PRECIS_CONFIG } from '../config/precisConfig';

interface ExamEngineProps {
  question: string;
  marks: number;
  tag: string;
  candidateName: string;
  userId?: string;
  initialEnableFullscreen?: boolean;
  onCancel: () => void;
  onSubmit: (answer: string, timeSeconds: number, wpm: number, precisMetadata?: any, clientMeta?: any, sessionId?: string) => Promise<{ counted?: boolean; integrityWarning?: boolean; blocked?: boolean } | void> | void;
  initialDraftAnswer?: string;
  initialElapsedSeconds?: number;
  onAutosaveDraft: (answer: string, elapsed: number, precisMetadata?: any) => void;
  isFreeStyle?: boolean;
  isFreeWords?: boolean;
  isPrecis?: boolean;
  passageText?: string;
  passageTitle?: string;
  passageSource?: 'custom' | 'library';
  precisTargetWords?: number;
  precisMinWords?: number;
  precisMaxWords?: number;
  durationMinutes?: number;
  testContext?: {
    testId?: string;
    courseId?: string;
    chapterId?: string;
    testTitle?: string;
    courseTitle?: string;
    chapterTitle?: string;
    testType?: 'descriptive';
  };
}

export default function ExamEngine({
  question,
  marks,
  tag,
  candidateName,
  userId,
  initialEnableFullscreen = false,
  onCancel,
  onSubmit,
  initialDraftAnswer = '',
  initialElapsedSeconds = 0,
  onAutosaveDraft,
  isFreeStyle = false,
  isFreeWords = false,
  isPrecis = false,
  passageText,
  passageTitle,
  passageSource = 'custom',
  precisTargetWords,
  precisMinWords,
  precisMaxWords,
  durationMinutes,
  testContext
}: ExamEngineProps) {
  
  const isPrecisMode = !!isPrecis && !!passageText;
  const passageWordCount = useMemo(() => isPrecisMode ? countWords(passageText || '') : 0, [isPrecisMode, passageText]);
  const defaultLimits = useMemo(() => isPrecisMode ? calculatePrecisLimits(passageWordCount) : null, [isPrecisMode, passageWordCount]);

  const effectiveTargetWords = precisTargetWords || defaultLimits?.targetWords || 200;
  const effectiveMinWords = precisMinWords || defaultLimits?.minAllowedWords || 180;
  const effectiveMaxWords = precisMaxWords || defaultLimits?.maxAllowedWords || 220;

  // Total duration: 30 mins for precis, 20 mins for 10M, 30 mins for 15M
  const totalDurationSeconds = isPrecisMode 
    ? (durationMinutes ? durationMinutes * 60 : 30 * 60)
    : (marks === 10 ? 20 * 60 : 30 * 60);

  const minWordLimit = isPrecisMode ? effectiveMinWords : (marks === 10 ? 400 : 600);
  const upperWordLimit = isPrecisMode ? effectiveMaxWords : (marks === 10 ? 420 : 620);

  // Typography & layout controls for passage
  const [passageFontSize, setPassageFontSize] = useState<number>(15);
  const [passageLineHeight, setPassageLineHeight] = useState<'normal' | 'relaxed'>('normal');
  const [passageHeightMode, setPassageHeightMode] = useState<'compact' | 'balanced' | 'expanded'>('balanced');
  const [mobilePrecisTab, setMobilePrecisTab] = useState<'passage' | 'answer'>('answer');

  // Sandbox States
  const [answer, setAnswer] = useState(initialDraftAnswer);
  const [elapsedSeconds, setElapsedSeconds] = useState(initialElapsedSeconds);
  const [autosaveStatus, setAutosaveStatus] = useState<'saved' | 'saving' | 'offline'>('saved');
  const [isExamModeFullscreen, setIsExamModeFullscreen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(isPrecisMode ? false : true);

  // Auto-blocking permanently closed — platform accessible to all
  const isWritingBlocked = false;
  const [submissionVerdictModal, setSubmissionVerdictModal] = useState<{
    isOpen: boolean;
    isWarning: boolean;
    message: string;
  } | null>(null);

  // Invisible Integrity Counters (collected client-side without exposing thresholds or rules)
  const sessionIdRef = useRef<string | null>(null);
  const pasteAttemptsRef = useRef(0);
  const dropEventsRef = useRef(0);
  const maxSingleInsertCharsRef = useRef(0);
  const trackedDeltaLengthRef = useRef(initialDraftAnswer.length);
  const focusLossCountRef = useRef(0);
  const prevAnswerLengthRef = useRef(initialDraftAnswer.length);
  
  // Question status: 'answered' | 'not_answered' | 'marked' | 'answered_and_marked'
  const [isMarkedForReview, setIsMarkedForReview] = useState(false);

  // Popups & Confirmations
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);
  
  // Warning banner toast
  const [activeWarning, setActiveWarning] = useState<string | null>(null);

  // Ref for focus and sync references
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef(answer);
  const elapsedSecondsRef = useRef(elapsedSeconds);
  const isAutoSubmittingRef = useRef(false);

  // Call POST /api/exam-sessions/start when the terminal opens
  useEffect(() => {
    let active = true;
    if (userId) {
      fetch('/api/exam-sessions/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, mode: isPrecis ? 'precis' : 'standard' })
      })
        .then(async (res) => {
          const data = await res.json().catch(() => ({}));
          if (data.sessionId && active) {
            sessionIdRef.current = data.sessionId;
          }
        })
        .catch(err => {
          console.warn('Session start fallback:', err);
        });
    }
    return () => { active = false; };
  }, [userId, isPrecis]);

  // Track window blur / tab focus loss for ADMIN AUDIT ONLY (never penalizes)
  useEffect(() => {
    const handleBlur = () => { focusLossCountRef.current++; };
    const handleVisChange = () => { if (document.hidden) focusLossCountRef.current++; };
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisChange);
    return () => {
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisChange);
    };
  }, []);

  useEffect(() => {
    answerRef.current = answer;
  }, [answer]);

  useEffect(() => {
    elapsedSecondsRef.current = elapsedSeconds;
  }, [elapsedSeconds]);

  // Word count helper (single source of truth)
  const wordCount = useMemo(() => {
    return countWords(answer);
  }, [answer]);

  // Determine current question status
  const currentStatus = useMemo<'answered' | 'not_answered' | 'marked' | 'answered_and_marked'>(() => {
    const hasText = wordCount > 0;
    if (isMarkedForReview) {
      return hasText ? 'answered_and_marked' : 'marked';
    }
    return hasText ? 'answered' : 'not_answered';
  }, [wordCount, isMarkedForReview]);

  // Remaining Countdown Timer seconds
  const remainingSeconds = Math.max(0, totalDurationSeconds - elapsedSeconds);

  // Activate fullscreen ONLY if requested by the user
  useEffect(() => {
    if (initialEnableFullscreen) {
      try {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
        setIsExamModeFullscreen(true);
      } catch {}
    }
  }, [initialEnableFullscreen]);

  // Synchronize fullscreen status smoothly without any strict penalty
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsExamModeFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  // User-controlled fullscreen toggle
  const toggleFullscreen = () => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
        setIsExamModeFullscreen(true);
      } else {
        document.exitFullscreen().catch(() => {});
        setIsExamModeFullscreen(false);
      }
    } catch {}
  };

  // Stable Autosave function
  const handlePerformAutosave = useCallback(() => {
    setAutosaveStatus('saving');
    try {
      onAutosaveDraft(answerRef.current, elapsedSecondsRef.current);
      setTimeout(() => {
        setAutosaveStatus('saved');
      }, 300);
    } catch {
      setAutosaveStatus('offline');
    }
  }, [onAutosaveDraft]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  // Periodic Autosave every 5 seconds
  useEffect(() => {
    const saveTimer = setInterval(() => {
      handlePerformAutosave();
    }, 5000);
    return () => clearInterval(saveTimer);
  }, [handlePerformAutosave]);

  // Submit action
  const handleFinalSubmit = useCallback(async () => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setShowSubmitModal(false);

    try {
      const minutes = Math.max(0.5, elapsedSecondsRef.current / 60);
      const count = countWords(answerRef.current);
      const calculatedWpm = Math.round(count / minutes);

      // Cleanly exit fullscreen if active
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }

      let precisMetadata = undefined;
      if (isPrecisMode && passageText) {
        const lifted = analyzeLiftedText(passageText, answerRef.current);
        precisMetadata = {
          isPrecis: true,
          originalPassage: passageText,
          passageTitle: passageTitle || 'Selected Passage',
          originalWords: passageWordCount,
          targetWords: effectiveTargetWords,
          minWords: effectiveMinWords,
          maxWords: effectiveMaxWords,
          passageSource: passageSource,
          copiedWordsCount: lifted.copiedWordsCount,
          copiedPercentage: lifted.copiedPercentage,
          copiedPhrases: lifted.copiedPhrases
        };
      }

      const clientMeta = {
        pasteAttempts: pasteAttemptsRef.current,
        dropEvents: dropEventsRef.current,
        maxSingleInsertChars: maxSingleInsertCharsRef.current,
        trackedDeltaLength: Math.max(0, trackedDeltaLengthRef.current),
        focusLossCount: focusLossCountRef.current
      };

      const res = await Promise.resolve(onSubmit(
        answerRef.current,
        elapsedSecondsRef.current,
        calculatedWpm,
        precisMetadata,
        clientMeta,
        sessionIdRef.current || undefined
      ));

      if (res && typeof res === 'object') {
        if (res.integrityWarning) {
          setSubmissionVerdictModal({
            isOpen: true,
            isWarning: true,
            message: "We detected unusual input behavior in your last attempt. Please type your answers yourself on the exam terminal. Repeated violations may lead to further restrictions."
          });
          return;
        }
      }
    } catch (err) {
      console.error('Error submitting answer:', err);
      setActiveWarning("Failed to submit answer. Returning to dashboard...");
      setTimeout(() => {
        onCancel();
      }, 1500);
    } finally {
      setIsSubmitting(false);
      isSubmittingRef.current = false;
    }
  }, [onSubmit, onCancel, isPrecisMode, passageText, passageTitle, passageWordCount, effectiveTargetWords, effectiveMinWords, effectiveMaxWords, passageSource]);

  // Timer counter & auto-submission when timer reaches 0 (or continuous stopwatch for Free Style)
  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedSeconds(prev => {
        const next = prev + 1;
        if (!isFreeStyle && next >= totalDurationSeconds) {
          clearInterval(interval);
          if (!isAutoSubmittingRef.current) {
            isAutoSubmittingRef.current = true;
            setActiveWarning("Time is up! Submitting test automatically...");
            setTimeout(() => {
              handleFinalSubmit();
            }, 1200);
          }
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isFreeStyle, totalDurationSeconds, handleFinalSubmit]);

  // Text changes handler with upper word limit enforcement
  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    const currentWords = countWords(val);

    // Track input delta length and largest single insertion
    const delta = val.length - prevAnswerLengthRef.current;
    prevAnswerLengthRef.current = val.length;
    if (delta > 0) {
      if (delta > maxSingleInsertCharsRef.current) {
        maxSingleInsertCharsRef.current = delta;
      }
      trackedDeltaLengthRef.current += delta;
    } else if (delta < 0) {
      trackedDeltaLengthRef.current += delta;
    }

    // Upper limit protection (bypassed when Free Words mode is active)
    if (!isFreeWords && currentWords > upperWordLimit) {
      setActiveWarning(`Upper word limit reached (${upperWordLimit} words). Typing stops at the limit.`);
      setTimeout(() => setActiveWarning(null), 3000);
      return;
    }

    setAnswer(val);
  };

  // Prevent selecting text blocks (collapse selection)
  const handleSelectText = () => {
    const target = textareaRef.current;
    if (!target) return;
    if (target.selectionStart !== target.selectionEnd) {
      target.setSelectionRange(target.selectionEnd, target.selectionEnd);
      setActiveWarning("Selecting text is restricted. Delete one letter at a time.");
      setTimeout(() => setActiveWarning(null), 2500);
    }
  };

  // Prevent Context Menu (Right Click)
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setActiveWarning("Right-Click Context Menu is disabled in the examination terminal.");
    setTimeout(() => setActiveWarning(null), 2500);
  };

  // Cut / Copy / Paste / Drop Disabled with invisible integrity counters
  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    pasteAttemptsRef.current++;
    setActiveWarning("Copy and paste are disabled. Type your answer.");
    setTimeout(() => setActiveWarning(null), 3000);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dropEventsRef.current++;
    setActiveWarning("Drag and drop is disabled in the examination terminal.");
    setTimeout(() => setActiveWarning(null), 2500);
  };

  const handleBeforeInput = (e: any) => {
    const inputType = e.inputType;
    if (inputType === 'insertFromPaste' || inputType === 'insertFromPasteAsQuotation') {
      e.preventDefault();
      pasteAttemptsRef.current++;
      setActiveWarning("Copy and paste are disabled. Type your answer.");
      setTimeout(() => setActiveWarning(null), 2500);
    } else if (inputType === 'insertFromDrop') {
      e.preventDefault();
      dropEventsRef.current++;
      setActiveWarning("Drag and drop is disabled in the examination terminal.");
      setTimeout(() => setActiveWarning(null), 2500);
    }
  };

  const handleCopy = (e: React.ClipboardEvent) => {
    e.preventDefault();
    setActiveWarning("Copying text is disabled in the examination terminal.");
    setTimeout(() => setActiveWarning(null), 2500);
  };

  const handleCut = (e: React.ClipboardEvent) => {
    e.preventDefault();
    setActiveWarning("Cut text feature is disabled in the examination terminal.");
    setTimeout(() => setActiveWarning(null), 2500);
  };

  // Keyboard Event Listener
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const key = e.key;
    const target = e.currentTarget;
    const pos = target.selectionStart ?? 0;
    const end = target.selectionEnd ?? 0;
    const val = target.value;

    // 1. Double spaces are restricted
    if (key === ' ') {
      if (pos > 0 && val[pos - 1] === ' ') {
        e.preventDefault();
        setActiveWarning("Double spaces are restricted. Only one space is allowed between words.");
        setTimeout(() => setActiveWarning(null), 2500);
        return;
      }
      if (!isFreeWords && wordCount >= upperWordLimit) {
        e.preventDefault();
        setActiveWarning(`Target upper word limit reached (${upperWordLimit} words). Typing stops at the limit.`);
        setTimeout(() => setActiveWarning(null), 2500);
        return;
      }
    }

    // 2. Enter cannot be pressed after a space
    if (key === 'Enter') {
      if (pos > 0 && val[pos - 1] === ' ') {
        e.preventDefault();
        setActiveWarning("Enter cannot be pressed after a space. Delete the space first, then press Enter.");
        setTimeout(() => setActiveWarning(null), 2500);
        return;
      }

      // 3. No blank lines. Press Enter only once to start a new paragraph
      if (pos === 0 || (pos > 0 && val[pos - 1] === '\n')) {
        e.preventDefault();
        setActiveWarning("No blank lines. Press Enter only once to start a new paragraph.");
        setTimeout(() => setActiveWarning(null), 2500);
        return;
      }

      if (!isFreeWords && wordCount >= upperWordLimit) {
        e.preventDefault();
        setActiveWarning(`Target upper word limit reached (${upperWordLimit} words). Typing stops at the limit.`);
        setTimeout(() => setActiveWarning(null), 2500);
        return;
      }
    }

    // 4. Delete one letter at a time with Backspace or Delete
    if ((key === 'Backspace' || key === 'Delete') && Math.abs(end - pos) > 1) {
      e.preventDefault();
      target.setSelectionRange(pos, pos);
      setActiveWarning("Delete one letter at a time with Backspace or Delete. Selecting and deleting blocks is not allowed.");
      setTimeout(() => setActiveWarning(null), 2500);
      return;
    }

    // Block Select All (Ctrl+A / Cmd+A)
    if ((e.ctrlKey || e.metaKey) && key.toLowerCase() === 'a') {
      e.preventDefault();
      setActiveWarning("Selecting all text is not allowed in the exam software.");
      setTimeout(() => setActiveWarning(null), 2500);
      return;
    }

    // Block Undo & Redo (Ctrl+Z, Ctrl+Y, Cmd+Z)
    if ((e.ctrlKey || e.metaKey) && (key.toLowerCase() === 'z' || key.toLowerCase() === 'y')) {
      e.preventDefault();
      setActiveWarning("Undo and redo are disabled in the exam software.");
      setTimeout(() => setActiveWarning(null), 2500);
      return;
    }

    // Block Deleting whole words (Ctrl+Backspace / Ctrl+Delete)
    if ((e.ctrlKey || e.metaKey) && (key === 'Backspace' || key === 'Delete')) {
      e.preventDefault();
      setActiveWarning("Deleting whole words is not allowed. Delete one letter at a time.");
      setTimeout(() => setActiveWarning(null), 2500);
      return;
    }

    // Block Selecting text with Shift + Arrows, Home, End
    if (e.shiftKey && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key)) {
      e.preventDefault();
      setActiveWarning("Selecting text is not allowed in the exam software.");
      setTimeout(() => setActiveWarning(null), 2500);
      return;
    }

    // Block Function keys F1 - F12
    if (/^F([1-9]|1[0-2])$/.test(key)) {
      e.preventDefault();
      setActiveWarning(`Function key ${key} is disabled during CBT Exam.`);
      setTimeout(() => setActiveWarning(null), 2500);
      return;
    }

    // Block Copy/Paste/Cut shortcuts
    if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x'].includes(key.toLowerCase())) {
      e.preventDefault();
      setActiveWarning("Copy and paste are disabled. Type your answer.");
      setTimeout(() => setActiveWarning(null), 2500);
      return;
    }

    // Block Browser Reload shortcuts
    if ((e.ctrlKey || e.metaKey) && (key.toLowerCase() === 'r' || key.toLowerCase() === 'w')) {
      e.preventDefault();
      setActiveWarning("Browser Navigation / Reload shortcuts are blocked.");
      setTimeout(() => setActiveWarning(null), 2500);
      return;
    }

    // Hotkey: Ctrl+S manually triggers draft save
    if ((e.ctrlKey || e.metaKey) && key.toLowerCase() === 's') {
      e.preventDefault();
      handlePerformAutosave();
      setActiveWarning("Draft saved successfully.");
      setTimeout(() => setActiveWarning(null), 2000);
      return;
    }

    // Hotkey: Ctrl+Enter opens submission confirmation whenever needed!
    if ((e.ctrlKey || e.metaKey) && key === 'Enter') {
      e.preventDefault();
      setShowSubmitModal(true);
      return;
    }

    // Upper word limit check (bypassed when Free Words mode is active)
    if (!isFreeWords && wordCount >= upperWordLimit && key.length === 1 && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      setActiveWarning(`Target upper word limit reached (${upperWordLimit} words). Typing stops at the limit.`);
      setTimeout(() => setActiveWarning(null), 2500);
      return;
    }
  };

  // Clear Response action
  const handleClearResponse = () => {
    if (window.confirm("Are you sure you want to clear your response for this question?")) {
      setAnswer('');
      setIsMarkedForReview(false);
      if (textareaRef.current) textareaRef.current.focus();
    }
  };

  // Format Timer Duration helper (MM:SS)
  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Clean subject name
  const getCleanSubjectTitle = () => {
    const upper = (tag || '').toUpperCase();
    if (upper.includes('ESI') || upper.includes('ECONOMIC')) return 'Economic and Social Issues (ESI)';
    if (upper.includes('FM') || upper.includes('FINANCE')) return 'Finance and Management (FM)';
    if (upper.includes('ENGLISH') || upper.includes('WRITING')) return 'English Writing Skills';
    return `${tag || 'Descriptive'} Paper`;
  };

  const displayName = candidateName.trim() || 'Candidate';

  if (isWritingBlocked) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-4 selection:bg-red-800">
        <div className="max-w-md w-full bg-slate-800 border-2 border-red-500/50 rounded-xs p-6 shadow-2xl text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-red-500/20 text-red-400 flex items-center justify-center border border-red-500/30">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-red-200 uppercase tracking-wide font-mono">Writing Access Blocked</h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Your account is blocked from writing because no genuine answer was written for 5 days in a row. You can still explore the platform. Request an unblock to start writing again.
          </p>
          <div className="pt-2">
            <button
              onClick={onCancel}
              className="w-full py-2.5 px-4 bg-red-700 hover:bg-red-600 text-white font-bold text-xs uppercase tracking-wider rounded-xs transition-colors cursor-pointer"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      id="exam-engine-root" 
      onContextMenu={handleContextMenu}
      className={`h-screen max-h-screen overflow-hidden bg-[#f4f6f9] text-slate-900 font-sans flex flex-col justify-between select-text ${
        isExamModeFullscreen ? 'fixed inset-0 z-50' : ''
      }`}
    >
      
      {/* ========================================================= */}
      {/* 1. TOP HEADER BANNER                                      */}
      {/* ========================================================= */}
      <header className="bg-[#1b365d] text-white border-b-2 border-[#0d1d35] px-3 sm:px-4 py-2 flex items-center justify-between shadow-xs shrink-0 select-none">
        
        {/* Left: Exam Identifier & Subject */}
        <div className="flex items-center gap-3">
          <BrandLogo variant="dark" size="sm" showSubtitle={false} />
          <div className="hidden lg:block h-6 w-px bg-slate-600/60"></div>
          <div className="bg-[#0f2342] text-amber-300 border border-amber-400/30 px-2 py-1 rounded-xs text-[10px] sm:text-[11px] font-black tracking-wider uppercase font-mono flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400" /> CBT Engine
          </div>
          <div>
            <h1 className="font-bold text-xs sm:text-sm tracking-tight text-white uppercase leading-none font-sans">
              {testContext?.testTitle ? `TEST SERIES: ${testContext.testTitle}` : `ANSWER WRITING (${marks} MARKS)`}
            </h1>
            <p className="text-[10px] text-slate-300 font-mono mt-1">
              Paper: <span className="text-amber-200 font-semibold">{testContext?.courseTitle || getCleanSubjectTitle()}</span> | Node: <span className="text-slate-200 font-bold">C2410</span>
            </p>
          </div>
        </div>

        {/* Right: Candidate Station Info & Countdown Time Left Timer */}
        <div className="flex items-center gap-3 sm:gap-4">
          
          {/* Candidate Profile Widget with Custom Name */}
          <div className="flex items-center gap-2 bg-[#0f2342] border border-slate-600/60 px-2.5 py-1 rounded-xs">
            <div className="w-7 h-7 sm:w-8 sm:h-8 bg-slate-200 text-slate-800 rounded-full flex items-center justify-center font-bold text-xs shrink-0 border border-slate-400">
              <User className="w-4 h-4 text-slate-700" />
            </div>
            <div className="text-left text-[11px] leading-tight">
              <span className="text-[9px] text-slate-400 font-mono block uppercase">Candidate</span>
              <span className="font-bold text-white uppercase truncate max-w-[110px] sm:max-w-[150px] block" title={displayName}>
                {displayName}
              </span>
            </div>
          </div>

          {/* Countdown Timer (or Stopwatch in Free Style) at top right */}
          {isFreeStyle ? (
            <div className="px-3 py-1 rounded-xs text-center shadow-inner flex items-center gap-2 border-2 bg-[#0b132b] border-[#4CC38A] text-white">
              <Clock className="w-4 h-4 text-[#4CC38A]" />
              <div className="text-left">
                <span className="text-[9px] text-[#4CC38A] font-mono font-bold uppercase tracking-wider block leading-none">
                  Stopwatch
                </span>
                <span className="text-sm sm:text-base font-black font-mono tracking-widest text-white leading-none mt-0.5 block" id="exam-elapsed-timer">
                  {formatTimer(elapsedSeconds)}
                </span>
              </div>
            </div>
          ) : (
            <div className={`px-3 py-1 rounded-xs text-center shadow-inner flex items-center gap-2 border-2 ${
              remainingSeconds <= 180 
                ? 'bg-red-950 border-red-500 text-red-200 animate-pulse' 
                : 'bg-[#0b132b] border-[#38bdf8] text-white'
            }`}>
              <Clock className={`w-4 h-4 ${remainingSeconds <= 180 ? 'text-red-400' : 'text-[#38bdf8]'}`} />
              <div className="text-left">
                <span className="text-[9px] text-[#38bdf8] font-mono font-bold uppercase tracking-wider block leading-none">
                  Time Left
                </span>
                <span className="text-sm sm:text-base font-black font-mono tracking-widest text-white leading-none mt-0.5 block" id="exam-elapsed-timer">
                  {formatTimer(remainingSeconds)}
                </span>
              </div>
            </div>
          )}

        </div>
      </header>

      {/* ========================================================= */}
      {/* 2. SUB-HEADER STRIP (Paper Info, Fullscreen & Controls)   */}
      {/* ========================================================= */}
      <div className="bg-[#337ab7] text-white px-3 sm:px-4 py-1.5 flex items-center justify-between text-xs shrink-0 select-none shadow-2xs">
        
        {/* Left Section Info */}
        <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto">
          <div className="bg-white text-[#1b365d] font-bold text-[11px] px-3 py-0.5 rounded-xs shadow-2xs uppercase tracking-wide">
            {getCleanSubjectTitle()}
          </div>
          
          <button
            onClick={() => setShowInstructionsModal(true)}
            className="hover:underline text-slate-100 font-medium text-[11px] flex items-center gap-1 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-sky-200" /> View Instructions
          </button>
        </div>

        {/* Right Section Controls: Ambience, Fullscreen Toggle, Autosave */}
        <div className="flex items-center gap-2 sm:gap-3">
          <ExamAmbiencePlayer />

          {/* User-Controlled Fullscreen Toggle */}
          <button
            onClick={toggleFullscreen}
            className="bg-[#245882] hover:bg-[#1b4363] text-white px-2.5 py-0.5 rounded-xs font-mono text-[10px] sm:text-[11px] flex items-center gap-1.5 cursor-pointer border border-[#1d476a] transition-colors"
            title="Toggle Full Screen Mode"
          >
            {isExamModeFullscreen ? (
              <>
                <Minimize2 className="w-3 h-3 text-emerald-300" />
                <span>Exit Full Screen</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3 h-3 text-sky-300" />
                <span>Full Screen</span>
              </>
            )}
          </button>

          {/* Palette Toggle */}
          <button
            onClick={() => setIsPaletteOpen(prev => !prev)}
            className="bg-[#245882] hover:bg-[#1b4363] text-white px-2.5 py-0.5 rounded-xs font-mono text-[10px] sm:text-[11px] hidden md:flex items-center gap-1.5 cursor-pointer border border-[#1d476a] transition-colors"
            title="Toggle Question Palette"
          >
            <Columns className="w-3 h-3 text-sky-300" />
            <span>{isPaletteOpen ? 'Hide Palette' : 'Show Palette'}</span>
          </button>

          {/* Autosave Status Badge */}
          <div className="flex items-center gap-1 bg-[#204d74] px-2 py-0.5 rounded-xs text-[10px] font-mono text-slate-200">
            <span className={`w-1.5 h-1.5 rounded-full ${autosaveStatus === 'saving' ? 'bg-amber-400 animate-ping' : 'bg-emerald-400'}`}></span>
            <span>{autosaveStatus === 'saving' ? 'Saving...' : 'Auto-Saved'}</span>
          </div>
        </div>
      </div>

      {/* Active Warning Notification Toast */}
      {activeWarning && (
        <div className="bg-red-600 text-white px-4 py-1.5 text-xs text-center font-bold tracking-wide animate-pulse shadow-md z-30 shrink-0">
          ⚠️ {activeWarning}
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. MAIN WORKSPACE: QUESTION + ANSWER TEXTAREA + PALETTE    */}
      {/* ========================================================= */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        
        {/* LEFT / CENTER PANEL: QUESTION PROMPT & TEXTAREA */}
        <main className="flex-1 flex flex-col min-h-0 min-w-0 p-2 sm:p-3 overflow-hidden bg-[#f4f6f9] gap-2">
          
          {isPrecisMode ? (
            <>
              {/* ========================================================= */}
              {/* BOX 1 (TOP BOX): REFERENCE PASSAGE                        */}
              {/* ========================================================= */}
              <div 
                className={`bg-white border-2 border-slate-300 rounded-xs shadow-2xs flex flex-col overflow-hidden shrink-0 transition-all duration-150 ${
                  passageHeightMode === 'compact' ? 'h-[26vh] min-h-[140px]' :
                  passageHeightMode === 'expanded' ? 'h-[42vh] min-h-[200px]' :
                  'h-[34vh] min-h-[170px]'
                }`}
                id="precis-box-1-passage"
              >
                {/* Header of Box 1 */}
                <div className="bg-[#e6edf4] border-b border-slate-300 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs select-none shrink-0">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <span className="bg-[#1b365d] text-white text-[10px] font-mono font-bold px-2 py-0.5 rounded-2xs uppercase tracking-wider flex items-center gap-1 shrink-0">
                      <BookOpen className="w-3 h-3 text-sky-300" /> Box 1: Reference Passage
                    </span>
                    <span className="font-bold text-slate-900 text-xs truncate max-w-xs sm:max-w-md" title={passageTitle || 'Editorial Passage'}>
                      {passageTitle || 'Editorial Reference Passage'}
                    </span>
                    <span className="bg-slate-200 border border-slate-300 text-slate-800 text-[10px] font-mono font-semibold px-2 py-0.5 rounded-2xs shrink-0">
                      Passage: <strong>{passageWordCount}</strong> words
                    </span>
                    <span className="hidden lg:inline-flex bg-blue-100 border border-blue-300 text-blue-900 text-[10px] font-mono font-bold px-2 py-0.5 rounded-2xs shrink-0">
                      Target 1/3: ~{effectiveTargetWords} words ({effectiveMinWords}–{effectiveMaxWords})
                    </span>
                  </div>

                  {/* Reading Utility Controls: Text sizing, Spacing, Height split */}
                  <div className="flex items-center gap-2">
                    {/* Font Size Selector */}
                    <div className="flex items-center gap-0.5 bg-white border border-slate-300 rounded-xs px-1 py-0.5 text-[11px] font-mono">
                      <span className="text-[10px] text-slate-500 font-semibold px-1">Font:</span>
                      <button
                        type="button"
                        onClick={() => setPassageFontSize(13)}
                        className={`px-1.5 py-0.2 rounded-2xs text-[10px] font-bold cursor-pointer transition-colors ${
                          passageFontSize === 13 ? 'bg-blue-700 text-white' : 'text-slate-700 hover:bg-slate-100'
                        }`}
                        title="Small font (13px)"
                      >
                        A-
                      </button>
                      <button
                        type="button"
                        onClick={() => setPassageFontSize(15)}
                        className={`px-1.5 py-0.2 rounded-2xs text-[10px] font-bold cursor-pointer transition-colors ${
                          passageFontSize === 15 ? 'bg-blue-700 text-white' : 'text-slate-700 hover:bg-slate-100'
                        }`}
                        title="Standard font (15px)"
                      >
                        A
                      </button>
                      <button
                        type="button"
                        onClick={() => setPassageFontSize(17)}
                        className={`px-1.5 py-0.2 rounded-2xs text-[10px] font-bold cursor-pointer transition-colors ${
                          passageFontSize === 17 ? 'bg-blue-700 text-white' : 'text-slate-700 hover:bg-slate-100'
                        }`}
                        title="Large font (17px)"
                      >
                        A+
                      </button>
                    </div>

                    {/* Height Proportion Split Selector */}
                    <div className="hidden sm:flex items-center gap-0.5 bg-white border border-slate-300 rounded-xs px-1 py-0.5 text-[10px] font-mono">
                      <span className="text-[10px] text-slate-500 font-semibold px-1">Height:</span>
                      <button
                        type="button"
                        onClick={() => setPassageHeightMode('compact')}
                        className={`px-1.5 py-0.2 rounded-2xs font-semibold cursor-pointer ${
                          passageHeightMode === 'compact' ? 'bg-blue-700 text-white' : 'text-slate-700 hover:bg-slate-100'
                        }`}
                        title="Compact passage height (28vh)"
                      >
                        30%
                      </button>
                      <button
                        type="button"
                        onClick={() => setPassageHeightMode('balanced')}
                        className={`px-1.5 py-0.2 rounded-2xs font-semibold cursor-pointer ${
                          passageHeightMode === 'balanced' ? 'bg-blue-700 text-white' : 'text-slate-700 hover:bg-slate-100'
                        }`}
                        title="Balanced passage height (38vh)"
                      >
                        40%
                      </button>
                      <button
                        type="button"
                        onClick={() => setPassageHeightMode('expanded')}
                        className={`px-1.5 py-0.2 rounded-2xs font-semibold cursor-pointer ${
                          passageHeightMode === 'expanded' ? 'bg-blue-700 text-white' : 'text-slate-700 hover:bg-slate-100'
                        }`}
                        title="Expanded passage height (48vh)"
                      >
                        50%
                      </button>
                    </div>
                  </div>
                </div>

                {/* Body of Box 1: Scrollable Reference Passage */}
                <div 
                  className="flex-1 p-3.5 sm:p-4 overflow-y-auto bg-[#fafbfc] text-slate-900 select-text leading-relaxed border-t border-slate-200"
                  style={{
                    fontSize: `${passageFontSize}px`,
                    lineHeight: passageLineHeight === 'relaxed' ? 1.8 : 1.6,
                    fontFamily: 'Charter, Georgia, "Times New Roman", serif'
                  }}
                  onCopy={(e) => {
                    e.preventDefault();
                    setActiveWarning("CBT Rule: Direct copying from the reference passage is disabled. Write the précis in your own words.");
                    setTimeout(() => setActiveWarning(null), 3500);
                  }}
                >
                  <div className="space-y-3 max-w-none text-justify">
                    {(passageText || '').split(/\n\s*\n/).map((para, idx) => (
                      <p key={idx} className="indent-4 sm:indent-6">
                        {para.trim()}
                      </p>
                    ))}
                  </div>
                </div>

                {/* Sub-strip at bottom of Box 1 */}
                <div className="bg-[#f8fafc] border-t border-slate-200 px-3 py-1 flex items-center justify-between text-[10px] text-slate-600 font-mono select-none shrink-0">
                  <span>Reference only (Non-editable) | Read thoroughly before summarizing</span>
                  <span className="text-slate-500">Scroll to read complete passage ↓</span>
                </div>
              </div>

              {/* ========================================================= */}
              {/* BOX 2 (BOTTOM BOX - DIRECTLY BELOW): PRÉCIS WRITING       */}
              {/* ========================================================= */}
              <div 
                className="flex-1 min-h-[160px] bg-white border-2 border-slate-300 rounded-xs flex flex-col overflow-hidden shadow-2xs w-full"
                id="precis-box-2-terminal"
              >
                {/* Header of Box 2 */}
                <div className="bg-[#f0f4f8] border-b border-slate-300 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 select-none">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <span className="bg-[#204d74] text-white text-[10px] font-mono font-bold px-2 py-0.5 rounded-2xs uppercase tracking-wider flex items-center gap-1 shrink-0">
                      Box 2: Candidate Précis Writing
                    </span>
                    <span className="text-[10px] text-slate-600 bg-amber-100 border border-amber-300 font-normal px-1.5 py-0.2 rounded-2xs hidden sm:flex items-center gap-0.5">
                      <Lock className="w-2.5 h-2.5 text-amber-800" /> Anti-Paste & Single Space Enforced
                    </span>

                    {/* Clear Response Tool */}
                    <div className="flex items-center gap-1 border-l border-slate-300 pl-2 sm:pl-3">
                      <button
                        onClick={handleClearResponse}
                        disabled={!answer}
                        className="px-2 py-0.5 bg-white border border-slate-300 text-red-700 hover:bg-red-50 disabled:opacity-40 rounded-xs text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                        title="Clear Précis Response"
                      >
                        <RotateCcw className="w-3 h-3" /> Clear
                      </button>
                    </div>
                  </div>

                  {/* Dynamic Live Word Count & Target Band Status */}
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="text-slate-700 font-bold uppercase text-[10px]">Précis Words:</span>
                    <span 
                      className={`px-2 py-0.5 rounded-xs border font-black ${
                        wordCount > effectiveMaxWords 
                          ? 'bg-red-100 text-red-800 border-red-300' 
                          : wordCount >= effectiveMinWords && wordCount <= effectiveMaxWords
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-400 ring-1 ring-emerald-300' 
                            : wordCount > 0
                              ? 'bg-amber-50 text-amber-900 border-amber-300'
                              : 'bg-slate-100 text-slate-800 border-slate-300'
                      }`}
                      id="exam-live-wordcount"
                    >
                      {wordCount} / {effectiveTargetWords}
                    </span>

                    {/* Target Band Pill */}
                    <span className="hidden sm:inline-flex text-[10px] px-1.5 py-0.5 rounded-2xs font-semibold border bg-slate-50 border-slate-300 text-slate-700">
                      Band: {effectiveMinWords}–{effectiveMaxWords}
                    </span>

                    {wordCount > 0 && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-2xs font-bold ${
                        wordCount > effectiveMaxWords 
                          ? 'bg-rose-100 text-rose-800'
                          : wordCount >= effectiveMinWords && wordCount <= effectiveMaxWords
                            ? 'bg-emerald-600 text-white'
                            : 'bg-amber-100 text-amber-800'
                      }`}>
                        {wordCount > effectiveMaxWords 
                          ? `+${wordCount - effectiveMaxWords}w over` 
                          : wordCount >= effectiveMinWords && wordCount <= effectiveMaxWords 
                            ? '✓ Target Met' 
                            : `-${effectiveMinWords - wordCount}w needed`}
                      </span>
                    )}
                  </div>
                </div>

                {/* Précis Answer Textarea */}
                <textarea
                  ref={textareaRef}
                  value={answer}
                  onChange={handleTextChange}
                  onKeyDown={handleKeyDown}
                  onSelect={handleSelectText}
                  onCopy={handleCopy}
                  onPaste={handlePaste}
                  onDrop={handleDrop}
                  onBeforeInput={handleBeforeInput}
                  onCut={handleCut}
                  spellCheck={false}
                  autoCorrect="off"
                  autoCapitalize="off"
                  autoComplete="off"
                  data-gramm="false"
                  data-enable-grammarly="false"
                  placeholder={`Write your précis response here in about one-third of the original passage length (~${effectiveTargetWords} words)...\n\nRecommended structure:\n[SUITABLE TITLE]\n[Write your continuous summary here in your own original words, capturing the core arguments of the passage in Box 1 above. Avoid copying sentences directly.]`}
                  className="flex-1 w-full p-3.5 sm:p-4 focus:outline-none bg-white text-slate-900 text-sm sm:text-base resize-none leading-relaxed tracking-normal placeholder-slate-400 select-text font-sans whitespace-pre-wrap"
                  style={{
                    lineHeight: '1.65',
                    fontFamily: 'Segoe UI, Calibri, Arial, sans-serif',
                    whiteSpace: 'pre-wrap'
                  }}
                  id="exam-answer-textarea"
                />

                {/* Bottom Keyboard Shortcut Bar */}
                <div className="bg-[#f8fafc] border-t border-slate-200 px-3 py-1 flex items-center justify-between text-[10px] text-slate-600 font-mono shrink-0 select-none">
                  <div className="flex items-center gap-3">
                    <span>QWERTY Layout | Single Space Only</span>
                    <span className="text-slate-400 hidden sm:inline">•</span>
                    <span className="text-slate-500 hidden sm:inline">Line 1 recommended for Title</span>
                  </div>
                  <span>Submit works whenever needed | Ctrl+Enter to submit</span>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* STANDARD DESCRIPTIVE QUESTION PROMPT CARD */}
              <div className="bg-white border border-slate-300 rounded-xs mb-2 shadow-2xs shrink-0 max-h-[30vh] overflow-y-auto">
                <div className="bg-[#e6edf4] border-b border-slate-300 px-3 py-1.5 flex items-center justify-between text-xs font-bold text-[#1b365d] select-none">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-blue-700"></span> Question 1 of 1
                  </span>
                  <div className="flex items-center gap-3 text-[11px] font-mono text-slate-700">
                    <span>Maximum Marks: <strong className="text-slate-900">{marks}.0</strong></span>
                    <span>Word Limit: <strong className="text-slate-900">{isFreeWords ? 'Free Words (No Min/Max)' : `${marks === 10 ? '400 to 420' : '600 to 620'} Words`}</strong></span>
                  </div>
                </div>
                
                <div className="p-3 text-slate-900 font-semibold text-xs sm:text-sm leading-relaxed select-text" id="exam-question-prompt">
                  {question}
                </div>
              </div>

              {/* STANDARD DESCRIPTIVE ANSWER-WRITING SURFACE */}
              <div className="flex-1 min-h-0 bg-white border border-slate-300 rounded-xs flex flex-col overflow-hidden shadow-2xs w-full">
                
                {/* Top Toolbar inside Writing Surface */}
                <div className="bg-[#f0f4f8] border-b border-slate-300 px-3 py-1.5 flex items-center justify-between text-xs shrink-0 select-none">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-[#1b365d] uppercase tracking-wider text-[11px] font-mono flex items-center gap-1.5">
                      Type Response Below:
                      <span className="text-[10px] text-slate-600 bg-amber-100 border border-amber-300 font-normal px-1.5 py-0.2 rounded-2xs flex items-center gap-0.5">
                        <Lock className="w-2.5 h-2.5 text-amber-800" /> Copy/Paste & Multi-Select Disabled
                      </span>
                    </span>
                    
                    {/* Clear Response Tool */}
                    <div className="flex items-center gap-1 border-l border-slate-300 pl-3">
                      <button
                        onClick={handleClearResponse}
                        disabled={!answer}
                        className="px-2 py-0.5 bg-white border border-slate-300 text-red-700 hover:bg-red-50 disabled:opacity-40 rounded-xs text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                        title="Clear Response"
                      >
                        <RotateCcw className="w-3 h-3" /> Clear Response
                      </button>
                    </div>
                  </div>

                  {/* Word Count Display (Live Counter) */}
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="text-slate-700 font-bold uppercase text-[10px]">Total Words:</span>
                    {isFreeWords ? (
                      <span
                        className={`px-2 py-0.5 rounded-xs border font-black ${
                          wordCount > 0
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                            : 'bg-slate-100 text-slate-900 border-slate-300'
                        }`}
                        id="exam-live-wordcount"
                      >
                        {wordCount} (Free Limit)
                      </span>
                    ) : (
                      <span 
                        className={`px-2 py-0.5 rounded-xs border font-black ${
                          wordCount >= upperWordLimit 
                            ? 'bg-red-100 text-red-800 border-red-300' 
                            : wordCount >= minWordLimit 
                              ? 'bg-emerald-50 text-emerald-900 border-emerald-300' 
                              : 'bg-slate-100 text-slate-900 border-slate-300'
                        }`}
                        id="exam-live-wordcount"
                      >
                        {wordCount} / {marks === 10 ? '400-420' : '600-620'}
                      </span>
                    )}
                  </div>
                </div>

                {/* EXPANDED FULL-HEIGHT DESCRIPTIVE TEXTAREA */}
                <textarea
                  ref={textareaRef}
                  value={answer}
                  onChange={handleTextChange}
                  onKeyDown={handleKeyDown}
                  onSelect={handleSelectText}
                  onCopy={handleCopy}
                  onPaste={handlePaste}
                  onDrop={handleDrop}
                  onBeforeInput={handleBeforeInput}
                  onCut={handleCut}
                  spellCheck={false}
                  autoCorrect="off"
                  autoCapitalize="off"
                  autoComplete="off"
                  data-gramm="false"
                  data-enable-grammarly="false"
                  placeholder="Type your descriptive answer here (Plain text only, double spaces restricted)..."
                  className="flex-1 min-h-[180px] w-full p-4 sm:p-5 focus:outline-none bg-white text-slate-900 text-sm sm:text-base resize-none leading-relaxed tracking-normal placeholder-slate-400 select-text font-sans whitespace-pre-wrap"
                  style={{
                    lineHeight: '1.65',
                    fontFamily: 'Segoe UI, Calibri, Arial, sans-serif',
                    whiteSpace: 'pre-wrap'
                  }}
                  id="exam-answer-textarea"
                />

                {/* Bottom Keyboard Shortcut Bar */}
                <div className="bg-[#f8fafc] border-t border-slate-200 px-3 py-1 flex items-center justify-between text-[10px] text-slate-600 font-mono shrink-0 select-none">
                  <span>Standard QWERTY Layout | Single Space Only</span>
                  <span>Submit works whenever needed | Ctrl+Enter to submit</span>
                </div>
              </div>
            </>
          )}

        </main>

        {/* RIGHT SIDE PANEL: QUESTION PALETTE */}
        {isPaletteOpen && (
          <aside className="w-64 bg-[#f0f4f8] border-l border-slate-300 flex flex-col justify-between p-3 shrink-0 hidden md:flex overflow-y-auto select-none">
            <div className="space-y-3">
              
              {/* Candidate Info Box */}
              <div className="bg-white border border-slate-300 p-2.5 rounded-xs flex items-center gap-2.5 shadow-2xs">
                <div className="w-10 h-10 bg-slate-200 text-slate-700 rounded-full flex items-center justify-center font-bold text-sm shrink-0 border border-slate-300">
                  <User className="w-5 h-5 text-slate-700" />
                </div>
                <div className="text-left leading-tight overflow-hidden">
                  <span className="text-[10px] text-slate-500 font-mono block uppercase">Candidate</span>
                  <span className="font-bold text-slate-900 text-xs uppercase truncate block" title={displayName}>
                    {displayName}
                  </span>
                  <span className="text-[10px] text-emerald-700 font-mono font-semibold block">System Node: C2410</span>
                </div>
              </div>

              {/* Status Color Legend matching the Screenshot */}
              <div className="bg-white border border-slate-300 p-2.5 rounded-xs space-y-2 text-[11px] font-medium text-slate-700 shadow-2xs">
                <span className="font-bold text-slate-900 block border-b border-slate-200 pb-1 uppercase tracking-wider text-[9px] font-mono">
                  Question Legend
                </span>
                
                <div className="space-y-1.5 pt-0.5">
                  {/* Answered: Green pentagon */}
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-emerald-600 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2L3 10V22H21V10L12 2Z" />
                    </svg>
                    <span>Answered ({currentStatus === 'answered' ? '1' : '0'})</span>
                  </div>

                  {/* Not Answered: Red tag */}
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-rose-600 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M3 2H21V14L12 22L3 14V2Z" />
                    </svg>
                    <span>Not Answered ({currentStatus === 'not_answered' ? '1' : '0'})</span>
                  </div>

                  {/* Not Visited: White square */}
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-slate-300 bg-white rounded-xs shrink-0"></div>
                    <span>Not Visited (0)</span>
                  </div>

                  {/* Marked for Review: Purple circle */}
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-[#7c3aed] shrink-0"></div>
                    <span>Marked for Review ({currentStatus === 'marked' ? '1' : '0'})</span>
                  </div>

                  {/* Answered & Marked: Purple circle with green checkmark */}
                  <div className="flex items-center gap-2">
                    <div className="relative w-4 h-4 shrink-0">
                      <div className="w-4 h-4 rounded-full bg-[#7c3aed]"></div>
                      <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-600 rounded-full border border-white flex items-center justify-center">
                        <svg className="w-1.5 h-1.5 text-white" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="M2.5 6L5 8.5L9.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    </div>
                    <span>Answered & Marked ({currentStatus === 'answered_and_marked' ? '1' : '0'})</span>
                  </div>
                </div>
              </div>

              {/* Question Palette Grid */}
              <div className="bg-white border border-slate-300 p-2.5 rounded-xs shadow-2xs">
                <span className="font-bold text-slate-900 block border-b border-slate-200 pb-1 uppercase tracking-wider text-[9px] font-mono mb-2">
                  Question Palette
                </span>
                
                <div className="grid grid-cols-4 gap-2">
                  <button
                    onClick={() => {
                      if (textareaRef.current) textareaRef.current.focus();
                    }}
                    className={`h-9 border text-xs font-bold rounded-2xs flex items-center justify-center cursor-pointer transition-all relative ${
                      currentStatus === 'answered'
                        ? 'bg-emerald-600 text-white border-emerald-700 ring-2 ring-emerald-400'
                        : currentStatus === 'answered_and_marked'
                          ? 'bg-[#7c3aed] text-white border-purple-700 ring-2 ring-purple-400'
                          : currentStatus === 'marked'
                            ? 'bg-[#7c3aed] text-white border-purple-700'
                            : 'bg-rose-600 text-white border-rose-700'
                    }`}
                  >
                    Q1
                    {currentStatus === 'answered_and_marked' && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border border-white flex items-center justify-center text-[8px] font-black">
                        ✓
                      </span>
                    )}
                  </button>
                </div>
              </div>

            </div>

            {/* Quick Status Stats */}
            <div className="bg-white border border-slate-300 p-2 rounded-xs text-[10px] font-mono text-slate-600 space-y-1">
              <div className="flex justify-between">
                <span>Total Words:</span>
                <strong className="text-slate-900">{wordCount}</strong>
              </div>
              <div className="flex justify-between">
                <span>Target Range:</span>
                <strong className="text-slate-900">{isFreeWords ? 'No Min / Max (Free)' : `${minWordLimit} - ${upperWordLimit} words`}</strong>
              </div>
              <div className="flex justify-between">
                <span>Submit Status:</span>
                <strong className="text-emerald-700 font-semibold">Active & Available</strong>
              </div>
            </div>
          </aside>
        )}

      </div>

      {/* ========================================================= */}
      {/* 4. BOTTOM ACTION CONTROL FOOTER                           */}
      {/* ========================================================= */}
      <footer className="bg-[#e0e8f0] border-t-2 border-slate-400 px-3 sm:px-4 py-2 flex items-center justify-between shrink-0 select-none shadow-md">
        
        {/* Left Side: Navigation & Review Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setIsMarkedForReview(prev => !prev);
              setActiveWarning(!isMarkedForReview ? "Question marked for review." : "Review mark removed.");
              setTimeout(() => setActiveWarning(null), 2500);
            }}
            className={`border font-bold text-xs px-3 py-1.5 rounded-xs transition-colors cursor-pointer shadow-2xs ${
              isMarkedForReview 
                ? 'bg-purple-700 text-white border-purple-800' 
                : 'bg-white hover:bg-purple-50 text-purple-800 border-purple-400'
            }`}
          >
            {isMarkedForReview ? 'Unmark Review' : 'Mark for Review & Next'}
          </button>

          <button
            onClick={handleClearResponse}
            disabled={!answer}
            className="bg-white hover:bg-red-50 text-red-700 disabled:opacity-40 border border-slate-400 font-bold text-xs px-3 py-1.5 rounded-xs transition-colors cursor-pointer shadow-2xs"
          >
            Clear Response
          </button>

          <button
            onClick={() => handlePerformAutosave()}
            className="bg-white hover:bg-slate-100 text-slate-800 border border-slate-400 font-bold text-xs px-3 py-1.5 rounded-xs transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
          >
            <Save className="w-3.5 h-3.5 text-blue-700" /> Save & Next
          </button>
          
          <button
            onClick={() => setShowCancelModal(true)}
            className="bg-white hover:bg-red-50 text-red-700 border border-slate-400 font-bold text-xs px-3 py-1.5 rounded-xs transition-colors cursor-pointer shadow-2xs"
          >
            Exit Exam
          </button>
        </div>

        {/* Right Side: Submit Button (Always clickable whenever needed!) */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => setShowSubmitModal(true)}
            disabled={isSubmitting}
            className="bg-[#337ab7] hover:bg-[#286090] disabled:opacity-50 text-white font-bold text-xs sm:text-sm px-5 sm:px-6 py-1.5 rounded-xs transition-all uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-xs border border-[#204d74]"
            id="exam-finish-submit-btn"
          >
            <CheckSquare className="w-4 h-4 text-white" /> {isSubmitting ? 'Submitting...' : 'Save & Submit Answer'}
          </button>
        </div>
      </footer>

      {/* ========================================================= */}
      {/* CONFIRMATION POPUP: SUBMIT EXAM                           */}
      {/* ========================================================= */}
      {showSubmitModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-2xs">
          <div className="bg-white border-2 border-slate-400 rounded-xs shadow-2xl max-w-md w-full overflow-hidden">
            <div className="bg-[#1b365d] text-white px-4 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                <h4 className="font-bold text-xs sm:text-sm uppercase tracking-wider font-mono">Exam Submission Confirmation</h4>
              </div>
            </div>
            
            <div className="p-5 space-y-3.5 text-xs text-slate-700">
              <p className="leading-relaxed">
                Are you sure you want to end your descriptive examination and submit your written response for evaluation?
              </p>
              
              <div className="bg-slate-100 border border-slate-300 p-3 rounded-xs font-mono space-y-1 text-[11px]">
                <div>• Candidate: <strong className="text-slate-900">{displayName}</strong></div>
                {isPrecisMode && (
                  <div>• Reference Passage: <strong className="text-slate-900">{passageTitle || 'Editorial Passage'} ({passageWordCount} words)</strong></div>
                )}
                <div>• {isPrecisMode ? 'Précis Word Count:' : 'Total Word Count:'} <strong className="text-slate-900">{wordCount} words</strong></div>
                <div>• {isFreeStyle ? 'Time Elapsed:' : 'Time Remaining:'} <strong className="text-slate-900">{formatTimer(isFreeStyle ? elapsedSeconds : remainingSeconds)}</strong></div>
                <div>• Target Budget: <strong className="text-slate-900">{isFreeWords ? `No Min / Max Word Limit (${marks}M)` : `${minWordLimit} to ${upperWordLimit} words (${isPrecisMode ? '30M Précis' : `${marks}M`})`}</strong></div>
              </div>

              {!isFreeWords && wordCount < minWordLimit && (
                <div className="bg-amber-50 border border-amber-300 p-2.5 rounded-xs text-[11px] text-amber-900 leading-relaxed">
                  <strong>Word Count Notice:</strong> Your current word count ({wordCount} words) is below the recommended target ({minWordLimit} words). You can still proceed to submit if you are finished.
                </div>
              )}

              <div className="bg-blue-50 border border-blue-200 p-2.5 rounded-xs text-[11px] text-blue-900 leading-relaxed">
                Your candidate name <strong>{displayName}</strong> will be printed on the official PDF transcript.
              </div>
            </div>

            <div className="bg-slate-100 border-t border-slate-300 py-2.5 px-4 flex justify-end gap-2">
              <button
                onClick={() => setShowSubmitModal(false)}
                disabled={isSubmitting}
                className="bg-white hover:bg-slate-200 disabled:opacity-50 text-slate-800 font-semibold text-xs px-4 py-1.5 rounded-xs border border-slate-400 transition-colors cursor-pointer"
              >
                Resume Writing
              </button>
              <button
                onClick={handleFinalSubmit}
                disabled={isSubmitting}
                className="bg-[#1b365d] hover:bg-[#10233f] disabled:opacity-50 text-white font-bold text-xs px-5 py-1.5 rounded-xs transition-colors uppercase tracking-wider cursor-pointer flex items-center gap-2"
                id="exam-confirm-submit-btn"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Answer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* CONFIRMATION POPUP: CANCEL / EXIT WORKFLOW                */}
      {/* ========================================================= */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-2xs">
          <div className="bg-white border-2 border-slate-400 rounded-xs shadow-2xl max-w-md w-full overflow-hidden">
            <div className="bg-red-800 text-white px-4 py-2.5 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-200 shrink-0" />
              <h4 className="font-bold text-xs sm:text-sm uppercase tracking-wider font-mono">Exit Terminal Confirmation</h4>
            </div>
            
            <div className="p-5 space-y-3 text-xs text-slate-700">
              <p className="leading-relaxed">
                You are about to exit the active descriptive examination terminal. Your current written draft will remain safely stored. You can resume this test from the home screen anytime.
              </p>
            </div>

            <div className="bg-slate-100 border-t border-slate-300 py-2.5 px-4 flex justify-end gap-2">
              <button
                onClick={() => setShowCancelModal(false)}
                className="bg-white hover:bg-slate-200 text-slate-800 font-semibold text-xs px-4 py-1.5 rounded-xs border border-slate-400 transition-colors cursor-pointer"
              >
                Return to Exam
              </button>
              <button
                onClick={onCancel}
                className="bg-red-800 hover:bg-red-900 text-white font-bold text-xs px-4 py-1.5 rounded-xs transition-colors uppercase tracking-wider cursor-pointer"
              >
                Save Draft & Exit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* INSTRUCTIONS MODAL                                        */}
      {/* ========================================================= */}
      {showInstructionsModal && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-2xs">
          <div className="bg-white border-2 border-slate-400 rounded-xs shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="bg-[#337ab7] text-white px-4 py-2.5 flex items-center justify-between">
              <h4 className="font-bold text-xs sm:text-sm uppercase tracking-wider font-mono">General Instructions & Exam Rules</h4>
              <button 
                onClick={() => setShowInstructionsModal(false)}
                className="text-white hover:text-slate-200 font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>
            
            <div className="p-5 space-y-3 text-xs text-slate-700 max-h-[60vh] overflow-y-auto leading-relaxed">
              <p className="font-bold text-slate-900 border-b pb-1">TCS iON Examination Environment Rules:</p>
              <ul className="list-disc pl-4 space-y-1.5">
                <li><strong>Duration:</strong> {isFreeStyle ? 'Free Style Mode (Stopwatch 00:00+, no auto-submit timeout).' : `${marks === 10 ? '20' : '30'} minutes. Auto-submits when time expires.`}</li>
                <li><strong>Word Budget:</strong> {isFreeWords ? 'Free Words Mode (No minimum or maximum word limit). Submit button is accessible at any time.' : `${marks === 10 ? '400 to 420' : '600 to 620'} words. Submit button is accessible at any time. Typing stops at the upper limit.`}</li>
                <li><strong>Typing Rules:</strong> Plain text only. Double spaces are restricted. Enter cannot be pressed after a space. No blank lines. Delete one letter at a time with Backspace or Delete. Copy/paste is disabled.</li>
                <li><strong>Full Screen:</strong> Full screen mode is optional. You can toggle it on or off anytime using the button in the top bar.</li>
                <li><strong>Autosave:</strong> Your draft response is saved automatically every 5 seconds. If page closes, you can resume from home.</li>
              </ul>
            </div>

            <div className="bg-slate-100 border-t border-slate-300 py-2.5 px-4 flex justify-end">
              <button
                onClick={() => setShowInstructionsModal(false)}
                className="bg-[#337ab7] hover:bg-[#286090] text-white font-bold text-xs px-5 py-1.5 rounded-xs transition-colors cursor-pointer"
              >
                Close Instructions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUBMISSION VERDICT MODAL (Integrity Warning or Neutral)   */}
      {/* ========================================================= */}
      {submissionVerdictModal?.isOpen && (
        <div className="fixed inset-0 bg-slate-900/70 flex items-center justify-center p-4 z-50 backdrop-blur-xs">
          <div className="bg-white border-2 border-slate-400 rounded-xs shadow-2xl max-w-md w-full overflow-hidden">
            <div className={`px-4 py-2.5 flex items-center justify-between text-white ${
              submissionVerdictModal.isWarning ? 'bg-red-700' : 'bg-slate-800'
            }`}>
              <h4 className="font-bold text-xs sm:text-sm uppercase tracking-wider font-mono flex items-center gap-1.5">
                {submissionVerdictModal.isWarning ? (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-300" /> Integrity Notice
                  </>
                ) : (
                  <>
                    <CheckSquare className="w-4 h-4 text-emerald-300" /> Practice Submission Recorded
                  </>
                )}
              </h4>
            </div>

            <div className="p-5 space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <p className="font-medium text-slate-800">
                {submissionVerdictModal.message}
              </p>
            </div>

            <div className="bg-slate-100 border-t border-slate-300 py-2.5 px-4 flex justify-end">
              <button
                onClick={() => {
                  setSubmissionVerdictModal(null);
                  onCancel(); // Return to dashboard
                }}
                className={`text-white font-bold text-xs px-5 py-2 rounded-xs transition-colors cursor-pointer uppercase tracking-wider ${
                  submissionVerdictModal.isWarning ? 'bg-red-700 hover:bg-red-800' : 'bg-slate-800 hover:bg-slate-900'
                }`}
              >
                {submissionVerdictModal.isWarning ? 'Understood' : 'Continue to Dashboard'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
