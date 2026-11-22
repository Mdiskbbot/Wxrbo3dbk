/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User as UserIcon, Maximize } from 'lucide-react';

interface ExamInstructionsScreenProps {
  marks: number;
  tag: string;
  question: string;
  isFreeStyle?: boolean;
  isFreeWords?: boolean;
  defaultCandidateName?: string;
  onCancel: () => void;
  onReadyToBegin: (candidateName: string, enableFullscreen: boolean) => void;
}

export default function ExamInstructionsScreen({
  marks,
  tag,
  question,
  isFreeStyle = false,
  isFreeWords = false,
  defaultCandidateName = 'Candidate',
  onCancel,
  onReadyToBegin,
}: ExamInstructionsScreenProps) {
  const [candidateName, setCandidateName] = useState(defaultCandidateName || 'Candidate');
  const [hasAgreed, setHasAgreed] = useState(false);
  const [enableFullscreen, setEnableFullscreen] = useState(false);

  const isPrecis = tag?.toLowerCase().includes('precis');
  const durationMinutes = isPrecis ? 30 : (marks === 10 ? 20 : 30);
  const wordLimitText = isPrecis
    ? 'Target 1/3 of passage (Allowed Band: ±10%)'
    : isFreeWords
      ? 'No Min & Max Limit (Free Words)'
      : (marks === 10 ? '400 to 420' : '600 to 620');

  const handleBegin = () => {
    if (!hasAgreed) return;
    const trimmedName = candidateName.trim() || 'Candidate';
    onReadyToBegin(trimmedName, enableFullscreen);
  };

  const displayNameTruncated = candidateName.trim() || 'Candidate';

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans flex flex-col justify-between selection:bg-sky-200">
      
      {/* Top Header Bar */}
      <header className="border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-xs z-20">
        <h1 className="text-[#0d4771] font-bold text-base sm:text-lg tracking-tight">
          Answer Writing ({marks} Marks)
          {isFreeStyle && <span className="text-emerald-700 text-sm font-semibold font-mono ml-2">• Free Style</span>}
          {isFreeWords && <span className="text-emerald-700 text-sm font-semibold font-mono ml-2">• Free Words</span>}
        </h1>

        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-xs shrink-0">
            <UserIcon className="w-4 h-4 text-slate-600" />
          </div>
          <span className="font-bold text-slate-800 text-xs sm:text-sm truncate max-w-[140px]">
            {displayNameTruncated.length > 8 ? displayNameTruncated.slice(0, 8) + '...' : displayNameTruncated}
          </span>
        </div>
      </header>

      {/* Main Instructions Content */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-8 py-6 space-y-6">
        
        {/* Main Title */}
        <h2 className="text-[#0d4771] font-bold text-2xl sm:text-3xl tracking-tight">
          General Instructions
        </h2>

        {/* 1. Duration */}
        <section className="space-y-2">
          <h3 className="font-bold text-slate-900 text-base sm:text-lg">
            Duration & Timing
          </h3>
          {isFreeStyle ? (
            <ul className="space-y-2 text-slate-800 text-sm sm:text-[15px] leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 mt-2"></span>
                <span>This practice session is in <strong>Free Style Mode (Un-timed Practice)</strong>.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 mt-2"></span>
                <span>The stopwatch timer at the top right starts from 00:00 and counts up continuously.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 mt-2"></span>
                <span>There is no auto-submission timeout. Take your time and click <strong>Save & Submit</strong> when you finish.</span>
              </li>
            </ul>
          ) : (
            <ul className="space-y-2 text-slate-800 text-sm sm:text-[15px] leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
                <span>The total duration of this test is <strong>{durationMinutes} minutes</strong>.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
                <span>The countdown timer at the top right shows the time left.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
                <span>When the timer reaches zero, the test is <strong>submitted automatically</strong>.</span>
              </li>
            </ul>
          )}
        </section>

        {/* 2. Test structure */}
        <section className="space-y-3">
          <h3 className="font-bold text-slate-900 text-base sm:text-lg">
            Test structure
          </h3>
          <div className="border border-slate-200 rounded-md overflow-hidden shadow-2xs">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#eaf3fa] text-[#0d4771] font-bold text-xs sm:text-sm">
                <tr>
                  <th className="py-2.5 px-4 font-bold border-b border-slate-200">Section</th>
                  <th className="py-2.5 px-4 font-bold border-b border-slate-200 text-center">Questions</th>
                  <th className="py-2.5 px-4 font-bold border-b border-slate-200 text-right sm:text-center">Word limit</th>
                </tr>
              </thead>
              <tbody className="bg-white text-slate-800 text-xs sm:text-sm">
                <tr>
                  <td className="py-3 px-4 font-normal text-slate-800">Answer Writing</td>
                  <td className="py-3 px-4 text-center text-slate-800">1</td>
                  <td className="py-3 px-4 text-right sm:text-center text-slate-800">{wordLimitText}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 3. Navigating the test */}
        <section className="space-y-3">
          <h3 className="font-bold text-slate-900 text-base sm:text-lg">
            Navigating the test
          </h3>
          <ul className="space-y-2 text-slate-800 text-sm sm:text-[15px] leading-relaxed">
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
              <span>The question palette on the right shows the status of every question. Click a number to go to that question. The arrow on the palette edge hides or shows it.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
              <span><strong>Save & Next</strong> saves your answer and moves to the next question. <strong>Mark for Review & Next</strong> marks the question so that you can come back to it. <strong>Clear Response</strong> removes your answer.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
              <span>Your answer is saved as you type, even if you do not press Save.</span>
            </li>
          </ul>

          {/* Palette Icons Legend */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs sm:text-sm text-slate-700">
            <div className="flex items-center gap-3">
              <svg className="w-6 h-6 text-emerald-600 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2L3 10V22H21V10L12 2Z" />
              </svg>
              <span>Answered</span>
            </div>

            <div className="flex items-center gap-3">
              <svg className="w-6 h-6 text-rose-600 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                <path d="M3 2H21V14L12 22L3 14V2Z" />
              </svg>
              <span>Not Answered</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-6 h-6 border-2 border-slate-300 bg-white rounded-xs shrink-0"></div>
              <span>Not Visited</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-[#7c3aed] shrink-0"></div>
              <span>Marked for Review</span>
            </div>

            <div className="flex items-center gap-3 sm:col-span-2">
              <div className="relative w-6 h-6 shrink-0">
                <div className="w-6 h-6 rounded-full bg-[#7c3aed]"></div>
                <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-600 rounded-full border border-white flex items-center justify-center">
                  <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M2.5 6L5 8.5L9.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>
              <span>Answered and Marked for Review</span>
            </div>
          </div>
        </section>

        {/* 4. Typing rules (same as the exam software) */}
        <section className="space-y-2">
          <h3 className="font-bold text-slate-900 text-base sm:text-lg">
            Typing rules (same as the exam software)
          </h3>
          <ul className="space-y-2 text-slate-800 text-sm sm:text-[15px] leading-relaxed">
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
              <span><strong>Plain text only.</strong> Bullet points, bold, italics and underline are not available.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
              <span><strong>Double spaces are restricted.</strong> Only one space is allowed between words.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
              <span><strong>Enter cannot be pressed after a space.</strong> Delete the space first, then press Enter.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
              <span><strong>No blank lines.</strong> Press Enter only once to start a new paragraph.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
              <span><strong>Delete one letter at a time with Backspace or Delete.</strong> Selecting text, select all, undo and deleting whole words are not allowed.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
              <span><strong>Copy and paste are disabled.</strong> Type your answer.</span>
            </li>
            {isFreeWords ? (
              <li className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 mt-2"></span>
                <span><strong>Free Words Mode Active (No Min &amp; Max Word Limit).</strong> You can write short answers for small questions or longer responses without typing stopping at a cap.</span>
              </li>
            ) : (
              <li className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
                <span><strong>You cannot write more than the upper word limit of a question.</strong> Typing stops at the limit.</span>
              </li>
            )}
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
              <span><strong>Save & Submit Answer</strong> is accessible at any time whenever you are ready to submit your test.</span>
            </li>
          </ul>
        </section>

        {/* 5. Test rules */}
        <section className="space-y-2">
          <h3 className="font-bold text-slate-900 text-base sm:text-lg">
            Test rules
          </h3>
          <ul className="space-y-2 text-slate-800 text-sm sm:text-[15px] leading-relaxed">
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
              <span>Full screen mode is <strong>optional</strong>. You can choose to activate full screen or toggle it anytime from the top bar.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
              <span>If the page closes by mistake, you can resume the test from the home screen.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
              <span>When you submit, your answer script is safely saved to your personal writing history for later review.</span>
            </li>
          </ul>
        </section>

        {/* 6. Evaluation criteria in the exam */}
        <section className="space-y-2">
          <h3 className="font-bold text-slate-900 text-base sm:text-lg">
            Evaluation criteria in the exam
          </h3>
          <ul className="space-y-2 text-slate-800 text-sm sm:text-[15px] leading-relaxed">
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
              <span><strong>Format:</strong> following the required structure.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
              <span><strong>Content:</strong> relevance, clarity and completeness.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#1e88e5] shrink-0 mt-2"></span>
              <span><strong>Language:</strong> grammar, coherence, vocabulary and sentence structure.</span>
            </li>
          </ul>
        </section>

        {/* 7. Custom Candidate Name Input */}
        <section className="pt-2">
          <label htmlFor="candidate-name-input" className="block text-slate-800 text-sm sm:text-[15px] font-normal mb-2">
            Your name (shown on the test screen, optional)
          </label>
          <input
            id="candidate-name-input"
            type="text"
            value={candidateName}
            onChange={(e) => setCandidateName(e.target.value)}
            placeholder="Candidate"
            className="w-full sm:max-w-md px-3.5 py-2.5 bg-white border border-slate-300 rounded-md text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all placeholder:text-slate-400"
          />
        </section>

        {/* 8. Full Screen Mode Option (User Choice) */}
        <section className="pt-2 pb-1 border-t border-slate-100">
          <label className="flex items-start gap-3 cursor-pointer select-none bg-slate-50 border border-slate-200 p-3 rounded-md hover:bg-slate-100/70 transition-colors">
            <input
              type="checkbox"
              checked={enableFullscreen}
              onChange={(e) => setEnableFullscreen(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer shrink-0"
              id="enable-fullscreen-checkbox"
            />
            <div className="text-slate-800 text-xs sm:text-sm leading-snug">
              <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Maximize className="w-3.5 h-3.5 text-sky-600" /> Enable Full Screen Mode (Optional)
              </span>
              <p className="text-slate-500 text-xs mt-0.5">
                Activate full screen for an immersive exam hall experience. You can toggle this on or off anytime.
              </p>
            </div>
          </label>
        </section>

        {/* 9. Declaration Checkbox */}
        <section className="pt-1">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={hasAgreed}
              onChange={(e) => setHasAgreed(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer shrink-0"
              id="agree-instructions-checkbox"
            />
            <span className="text-slate-800 text-xs sm:text-sm leading-relaxed">
              I have read and understood the instructions. I will attempt this test honestly without outside help.
            </span>
          </label>
        </section>

      </main>

      {/* Sticky Bottom Actions Bar */}
      <footer className="border-t border-slate-200 bg-white px-4 sm:px-8 py-3.5 sticky bottom-0 z-20 flex items-center justify-center sm:justify-end gap-3 shadow-xs">
        <button
          type="button"
          onClick={onCancel}
          className="px-6 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors cursor-pointer"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={handleBegin}
          disabled={!hasAgreed}
          id="btn-ready-to-begin"
          className="px-6 py-2 rounded-md bg-[#54a0d8] hover:bg-[#438ec5] text-white text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-2xs"
        >
          I am ready to begin
        </button>
      </footer>

    </div>
  );
}
