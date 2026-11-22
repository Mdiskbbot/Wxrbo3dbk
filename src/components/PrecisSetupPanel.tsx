/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { 
  FileText, 
  BookOpen, 
  Sparkles, 
  Scissors, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Award, 
  Search, 
  Filter, 
  ShieldCheck, 
  ArrowRight,
  Info,
  Layers,
  ChevronRight,
  Check
} from 'lucide-react';
import { PrecisPassage, Attempt } from '../types';
import { PRECIS_CONFIG } from '../config/precisConfig';
import { 
  countWords, 
  calculatePrecisLimits, 
  trimToMaxWords, 
  cleanPastedText 
} from '../utils/wordCounter';

interface PrecisSetupPanelProps {
  passages: PrecisPassage[];
  userAttempts: Attempt[];
  onStartExam: (config: {
    question: string;
    marks: number;
    tag: string;
    isPrecis: true;
    passageText: string;
    passageTitle: string;
    passageSource: 'custom' | 'library';
    precisTargetWords: number;
    precisMinWords: number;
    precisMaxWords: number;
    durationMinutes: number;
  }) => void;
}

export default function PrecisSetupPanel({
  passages,
  userAttempts,
  onStartExam
}: PrecisSetupPanelProps) {
  const [subMode, setSubMode] = useState<'custom' | 'library'>('custom');

  // Custom passage form state
  const [customText, setCustomText] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customSource, setCustomSource] = useState('');
  const [customTopic, setCustomTopic] = useState<string>('Economy');
  const [showCleanNotification, setShowCleanNotification] = useState<string | null>(null);
  const [isPrivacyExpanded, setIsPrivacyExpanded] = useState<boolean>(false);

  // Library selection state
  const [selectedPassageId, setSelectedPassageId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');

  // Debounced word count calculation for 2,000 word smooth typing
  const [debouncedCustomText, setDebouncedCustomText] = useState(customText);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedCustomText(customText);
    }, 150);
    return () => clearTimeout(handler);
  }, [customText]);

  const customWordCount = useMemo(() => {
    return countWords(debouncedCustomText);
  }, [debouncedCustomText]);

  const customLimits = useMemo(() => {
    return calculatePrecisLimits(customWordCount);
  }, [customWordCount]);

  // Selected library passage
  const selectedLibraryPassage = useMemo(() => {
    return passages.find(p => p.id === selectedPassageId) || null;
  }, [passages, selectedPassageId]);

  const libraryLimits = useMemo(() => {
    if (!selectedLibraryPassage) return null;
    return calculatePrecisLimits(selectedLibraryPassage.wordCount);
  }, [selectedLibraryPassage]);

  // Set of practiced passage titles / IDs
  const practicedSet = useMemo(() => {
    const set = new Set<string>();
    userAttempts.forEach(att => {
      if (att.attemptType === 'precis') {
        if (att.passageTitle) set.add(att.passageTitle.toLowerCase());
        if (att.question) set.add(att.question.toLowerCase());
      }
    });
    return set;
  }, [userAttempts]);

  // Filtered published library passages
  const filteredPassages = useMemo(() => {
    return passages.filter(p => {
      if (p.status !== 'Published') return false;
      if (topicFilter !== 'all' && p.topic !== topicFilter) return false;
      if (difficultyFilter !== 'all' && p.difficulty !== difficultyFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = p.title.toLowerCase().includes(q);
        const matchSource = p.source?.toLowerCase().includes(q);
        const matchTopic = p.topic.toLowerCase().includes(q);
        const matchTag = p.tags?.some(t => t.toLowerCase().includes(q));
        if (!matchTitle && !matchSource && !matchTopic && !matchTag) return false;
      }
      return true;
    });
  }, [passages, topicFilter, difficultyFilter, searchQuery]);

  // Clean custom text action
  const handleCleanText = () => {
    if (!customText.trim()) return;
    const { cleaned, removedLinesCount } = cleanPastedText(customText);
    setCustomText(cleaned);
    setShowCleanNotification(`Cleaned! Formatted paragraphs and removed ${removedLinesCount} clutter lines.`);
    setTimeout(() => setShowCleanNotification(null), 4000);
  };

  // Trim to 2,000 words action
  const handleTrimToMax = () => {
    if (customWordCount <= 2000) return;
    const confirmed = window.confirm(
      `Your passage has ${customWordCount} words. Trim it to exactly the first 2,000 words? Content after the 2,000th word will be removed.`
    );
    if (confirmed) {
      const trimmed = trimToMaxWords(customText, 2000);
      setCustomText(trimmed);
      setShowCleanNotification('Trimmed text cleanly to exactly 2,000 words.');
      setTimeout(() => setShowCleanNotification(null), 4000);
    }
  };

  // Launch Custom Precis Exam
  const handleStartCustomExam = () => {
    if (!customLimits.isPassageValid || customWordCount < 150 || customWordCount > 2000) {
      return;
    }

    const title = customTitle.trim() || 'Custom Editorial Passage';
    const questionText = `Write a précis of the following passage in about ${customLimits.targetWords} words (allowed band: ${customLimits.minAllowedWords} to ${customLimits.maxAllowedWords} words). Provide an appropriate title.`;

    onStartExam({
      question: questionText,
      marks: PRECIS_CONFIG.precisMarks,
      tag: `Precis (${customTopic})`,
      isPrecis: true,
      passageText: customText.trim(),
      passageTitle: title,
      passageSource: 'custom',
      precisTargetWords: customLimits.targetWords,
      precisMinWords: customLimits.minAllowedWords,
      precisMaxWords: customLimits.maxAllowedWords,
      durationMinutes: PRECIS_CONFIG.durationMinutes
    });
  };

  // Launch Library Precis Exam
  const handleStartLibraryExam = () => {
    if (!selectedLibraryPassage || !libraryLimits) return;

    const questionText = `Write a précis of the following passage in about ${selectedLibraryPassage.suggestedPrecisWords || libraryLimits.targetWords} words (allowed band: ${selectedLibraryPassage.precisMinWords || libraryLimits.minAllowedWords} to ${selectedLibraryPassage.precisMaxWords || libraryLimits.maxAllowedWords} words). Provide an appropriate title.`;

    onStartExam({
      question: questionText,
      marks: PRECIS_CONFIG.precisMarks,
      tag: `Precis (${selectedLibraryPassage.topic})`,
      isPrecis: true,
      passageText: selectedLibraryPassage.passageText,
      passageTitle: selectedLibraryPassage.title,
      passageSource: 'library',
      precisTargetWords: selectedLibraryPassage.suggestedPrecisWords || libraryLimits.targetWords,
      precisMinWords: selectedLibraryPassage.precisMinWords || libraryLimits.minAllowedWords,
      precisMaxWords: selectedLibraryPassage.precisMaxWords || libraryLimits.maxAllowedWords,
      durationMinutes: PRECIS_CONFIG.durationMinutes
    });
  };

  return (
    <div className="space-y-6">
      
      {/* SECTION TABS: CUSTOM PASTE vs LIBRARY */}
      <div className="flex items-center gap-2 p-1.5 bg-[#FFFDF8] border border-[#EBE7F5] rounded-2xl w-fit">
        <button
          type="button"
          onClick={() => setSubMode('custom')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-display font-semibold transition-all cursor-pointer min-h-[40px] ${
            subMode === 'custom'
              ? 'bg-[#6F7BF7] text-white shadow-sm'
              : 'text-[#7A7592] hover:text-[#3B3556] hover:bg-[#E6E0FF]/40'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Paste Your Own Passage</span>
        </button>

        <button
          type="button"
          onClick={() => setSubMode('library')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-display font-semibold transition-all cursor-pointer min-h-[40px] ${
            subMode === 'library'
              ? 'bg-[#6F7BF7] text-white shadow-sm'
              : 'text-[#7A7592] hover:text-[#3B3556] hover:bg-[#E6E0FF]/40'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Passage Library ({filteredPassages.length})</span>
        </button>
      </div>

      {/* ==================================================================== */}
      {/* OPTION A: PASTE YOUR OWN PASSAGE                                     */}
      {/* ==================================================================== */}
      {subMode === 'custom' && (
        <div className="space-y-5">
          
          {/* Optional Meta Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-display font-semibold text-[#5F587A] mb-1.5">
                Passage Title / Headline <span className="font-sans text-[11px] text-[#A09CB3] font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g. RBI Monetary Policy & Inflation Conundrum"
                className="w-full bg-[#FFFDF8] border border-[#E4DEF8] rounded-2xl px-4 py-2.5 text-xs sm:text-sm text-[#3B3556] placeholder-[#A09CB3] focus:outline-none focus:ring-2 focus:ring-[#6F7BF7]/30 focus:border-[#6F7BF7] transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-display font-semibold text-[#5F587A] mb-1.5">
                Topic Category
              </label>
              <select
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                className="w-full bg-[#FFFDF8] border border-[#E4DEF8] rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#3B3556] focus:outline-none focus:ring-2 focus:ring-[#6F7BF7]/30 focus:border-[#6F7BF7] transition-all cursor-pointer"
              >
                <option value="Economy">Economy</option>
                <option value="Banking & Finance">Banking & Finance</option>
                <option value="Society">Society</option>
                <option value="Environment">Environment</option>
                <option value="Technology">Technology</option>
                <option value="Governance">Governance</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {/* Passage Textarea Area */}
          <div>
            <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
              <label className="text-xs font-display font-semibold text-[#5F587A] flex items-center gap-1.5">
                <span>Passage / Editorial Text</span>
                <span className="text-[11px] font-sans text-[#A09CB3]">(Max 2,000 words)</span>
              </label>

              {/* Action Tools: Clean Text, Trim */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCleanText}
                  disabled={!customText.trim()}
                  className="text-xs font-bold text-[#4B3E88] bg-[#E6E0FF] hover:bg-[#D9D1FC] border border-[#D5CCFA] px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-40 transition-colors shadow-2xs"
                  title="Strip HTML tags and web clutter like 'Read more'"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#6F7BF7]" />
                  <span>Clean Text</span>
                </button>

                {customWordCount > 2000 && (
                  <button
                    type="button"
                    onClick={handleTrimToMax}
                    className="text-xs font-bold text-[#A62646] bg-[#FFDCE5] hover:bg-[#FFCCD8] border border-[#F8B6C7] px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                  >
                    <Scissors className="w-3.5 h-3.5 text-[#A62646]" />
                    <span>Trim to 2,000 Words</span>
                  </button>
                )}
              </div>
            </div>

            {/* Notification alert */}
            {showCleanNotification && (
              <div className="mb-2 p-2.5 rounded-2xl bg-[#D8F3E6] border border-[#BCE8D3] text-[#1E7048] text-xs font-semibold flex items-center gap-2 animate-fadeIn shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-[#4CC38A] shrink-0" />
                <span>{showCleanNotification}</span>
              </div>
            )}

            <div className="relative">
              <textarea
                rows={8}
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Paste an article, editorial, essay, or newspaper passage here (Standard copy/paste works freely in this setup area)..."
                className="w-full bg-[#FFFDF8] border border-[#E4DEF8] rounded-2xl p-4 sm:p-5 text-xs sm:text-sm font-sans leading-relaxed text-[#3B3556] placeholder-[#A09CB3] focus:outline-none focus:ring-2 focus:ring-[#6F7BF7]/30 focus:border-[#6F7BF7] transition-all resize-y shadow-inner"
              />
            </div>

            {/* Live Word Counter Status Bar */}
            <div className="flex items-center justify-between text-xs mt-2 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="font-display font-semibold text-[#7A7592]">Passage Word Count:</span>
                <span className={`font-mono font-bold px-2.5 py-0.5 rounded-xl text-xs border ${
                  customWordCount === 0
                    ? 'bg-[#F2EFFB] text-[#7A7592] border-[#E4DEF8]'
                    : customWordCount < 150
                      ? 'bg-[#FFF1B8] text-[#856404] border-[#F2DE8C]'
                      : customWordCount <= 2000
                        ? 'bg-[#D8F3E6] text-[#1E7048] border-[#BCE8D3]'
                        : 'bg-[#FFDCE5] text-[#9A2143] border-[#F8B6C7]'
                }`}>
                  {customWordCount.toLocaleString()} / 2,000 Words
                </span>
              </div>

              {/* Status Hint */}
              <div className="text-[11px] font-semibold">
                {customWordCount === 0 && (
                  <span className="text-[#A09CB3]">Paste your passage to calculate précis target</span>
                )}
                {customWordCount > 0 && customWordCount < 150 && (
                  <span className="text-[#C47012] flex items-center gap-1 font-display">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#E68A1B]" />
                    Add at least 150 words for a meaningful précis
                  </span>
                )}
                {customWordCount >= 150 && customWordCount <= 2000 && (
                  <span className="text-[#1E7048] flex items-center gap-1 font-display">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#4CC38A]" />
                    {customLimits.statusHint}
                  </span>
                )}
                {customWordCount > 2000 && (
                  <span className="text-[#9A2143] font-bold flex items-center gap-1 font-display">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#E63956]" />
                    Over by {(customWordCount - 2000).toLocaleString()} words. Please trim text to begin.
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* DYNAMIC FORMULA CALCULATION PANEL */}
          {customWordCount >= 150 && customWordCount <= 2000 && (
            <div className="bg-[#E6E0FF]/50 border border-[#D9D1FC] rounded-2xl p-4 sm:p-5 space-y-3 text-xs shadow-2xs">
              <div className="flex items-center justify-between border-b border-[#D5CCFA] pb-2.5">
                <span className="font-display font-bold text-[#3B3556] flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#6F7BF7]" />
                  <span>RBI Grade B Phase II Précis Specifications</span>
                </span>
                <span className="bg-[#6F7BF7] text-white font-mono font-bold px-2.5 py-0.5 rounded-xl text-[10px] shadow-2xs">
                  30 Marks • 30 Minutes
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-center">
                <div className="bg-white/95 p-2.5 rounded-xl border border-[#E4DEF8] shadow-2xs">
                  <span className="text-[10px] font-display text-[#7A7592] block">Passage Words</span>
                  <strong className="text-sm font-mono text-[#3B3556]">{customWordCount}</strong>
                </div>
                <div className="bg-white/95 p-2.5 rounded-xl border border-[#E4DEF8] shadow-2xs">
                  <span className="text-[10px] font-display text-[#7A7592] block">Target (1/3)</span>
                  <strong className="text-sm font-mono text-[#6F7BF7]">{customLimits.targetWords} words</strong>
                </div>
                <div className="bg-white/95 p-2.5 rounded-xl border border-[#E4DEF8] shadow-2xs">
                  <span className="text-[10px] font-display text-[#7A7592] block">Allowed Band (±10%)</span>
                  <strong className="text-sm font-mono text-[#1E7048]">{customLimits.minAllowedWords} to {customLimits.maxAllowedWords}</strong>
                </div>
                <div className="bg-white/95 p-2.5 rounded-xl border border-[#E4DEF8] shadow-2xs">
                  <span className="text-[10px] font-display text-[#7A7592] block">Sectional Allocation</span>
                  <strong className="text-sm font-mono text-[#3B3556]">30 Mins</strong>
                </div>
              </div>

              <p className="text-[11px] text-[#5F587A] leading-relaxed font-sans">
                {PRECIS_CONFIG.uiPatternNote}
              </p>
            </div>
          )}

          {/* Privacy & Copyright Notes - Collapsible friendly chip */}
          <div className="bg-[#FFFDF8] border border-[#EBE7F5] rounded-2xl p-3 text-[11px] text-[#5F587A] transition-all">
            <button
              type="button"
              onClick={() => setIsPrivacyExpanded(!isPrivacyExpanded)}
              className="w-full flex items-center justify-between text-left cursor-pointer group"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#4CC38A] shrink-0" />
                <span className="font-display font-semibold text-[#3B3556] group-hover:text-[#6F7BF7] transition-colors">
                  Privacy & Editorial Copyright Assurance
                </span>
                <span className="text-[10px] bg-[#D8F3E6] text-[#1E7048] px-2 py-0.5 rounded-lg font-bold">Private to you</span>
              </div>
              <span className="text-xs text-[#7A7592] group-hover:text-[#3B3556] font-bold">
                {isPrivacyExpanded ? '− Less' : '+ More'}
              </span>
            </button>
            
            {isPrivacyExpanded && (
              <div className="mt-2.5 pt-2.5 border-t border-[#EBE7F5] space-y-1 text-[#7A7592] animate-fadeIn">
                <p>
                  <strong className="text-[#3B3556]">Privacy Assurance:</strong> Your pasted passage is completely private to your candidate account. It is stored strictly inside your practice history.
                </p>
                <p>
                  Paste articles or editorial text only for your personal educational practice.
                </p>
              </div>
            )}
          </div>

          {/* CTA: Initialize Précis Terminal */}
          <button
            type="button"
            onClick={handleStartCustomExam}
            disabled={!customLimits.isPassageValid || customWordCount < 150 || customWordCount > 2000}
            className="w-full clay-button bg-[#6F7BF7] hover:bg-[#5D6AE5] disabled:opacity-40 disabled:cursor-not-allowed text-white font-display font-bold py-3.5 px-6 rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer text-sm"
          >
            <FileText className="w-4 h-4 text-[#FFF1B8]" />
            <span>Start Precis Practice (Paper II • 30 Marks)</span>
            <ArrowRight className="w-4 h-4" />
          </button>

        </div>
      )}

      {/* ==================================================================== */}
      {/* OPTION B: CHOOSE FROM PASSAGE LIBRARY                                */}
      {/* ==================================================================== */}
      {subMode === 'library' && (
        <div className="space-y-4">
          
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#FFFDF8] border border-[#EBE7F5] p-3 rounded-2xl shadow-2xs">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#A09CB3] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search editorial passages by topic, title, source..."
                className="w-full bg-white border border-[#E4DEF8] rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-[#3B3556] placeholder-[#A09CB3] focus:outline-none focus:ring-2 focus:ring-[#6F7BF7]/30 focus:border-[#6F7BF7]"
              />
            </div>

            {/* Topic Filter */}
            <div className="flex items-center gap-2">
              <select
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                className="bg-white border border-[#E4DEF8] text-[#3B3556] text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:border-[#6F7BF7] cursor-pointer"
              >
                <option value="all">All Topics</option>
                <option value="Economy">Economy</option>
                <option value="Banking & Finance">Banking & Finance</option>
                <option value="Environment">Environment</option>
                <option value="Technology">Technology</option>
                <option value="Governance">Governance</option>
              </select>

              <select
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value)}
                className="bg-white border border-[#E4DEF8] text-[#3B3556] text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:border-[#6F7BF7] cursor-pointer"
              >
                <option value="all">All Difficulties</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
          </div>

          {/* Passages List */}
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {filteredPassages.length === 0 ? (
              <div className="p-8 text-center text-[#7A7592] bg-[#FFFDF8] border border-[#EBE7F5] rounded-2xl">
                <BookOpen className="w-8 h-8 text-[#A09CB3] mx-auto mb-2 opacity-60" />
                <p className="text-sm font-display font-bold text-[#3B3556]">No passages match your filters.</p>
                <p className="text-xs text-[#7A7592] mt-1">Try clearing your search query or switch back to "Paste Your Own Passage".</p>
              </div>
            ) : (
              filteredPassages.map((p) => {
                const isSelected = selectedPassageId === p.id;
                const isPracticed = practicedSet.has(p.title.toLowerCase());

                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedPassageId(p.id)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer text-left ${
                      isSelected
                        ? 'bg-[#E6E0FF]/40 border-[#6F7BF7] ring-2 ring-[#6F7BF7]/20 shadow-xs'
                        : 'bg-white border-[#EBE7F5] hover:border-[#D6D0EB] hover:bg-[#FAF9FF]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-display font-bold uppercase tracking-wider text-[#52449E] bg-[#E6E0FF] px-2.5 py-0.5 rounded-lg">
                            {p.topic}
                          </span>
                          <span className={`text-[10px] font-display font-bold px-2 py-0.5 rounded-lg ${
                            p.difficulty === 'Hard'
                              ? 'bg-[#FFDCE5] text-[#9A2143]'
                              : p.difficulty === 'Medium'
                                ? 'bg-[#FFF1B8] text-[#856404]'
                                : 'bg-[#D8F3E6] text-[#1E7048]'
                          }`}>
                            {p.difficulty}
                          </span>
                          {isPracticed && (
                            <span className="text-[10px] font-display font-bold bg-[#D8F3E6] text-[#1E7048] px-2 py-0.5 rounded-lg flex items-center gap-1">
                              <Check className="w-3 h-3 text-[#4CC38A]" /> Practiced
                            </span>
                          )}
                          {p.isFeatured && (
                            <span className="text-[10px] font-display font-bold bg-[#FFF1B8] text-[#856404] px-2 py-0.5 rounded-lg">
                              ★ Featured
                            </span>
                          )}
                        </div>

                        <h4 className="font-display font-bold text-[#3B3556] text-sm leading-snug">
                          {p.title}
                        </h4>
                        {p.source && (
                          <p className="text-xs text-[#7A7592] font-medium">
                            Source: {p.source}
                          </p>
                        )}
                      </div>

                      {/* Right word count */}
                      <div className="text-right shrink-0">
                        <span className="font-mono font-bold text-xs text-[#3B3556] block">
                          {p.wordCount} Words
                        </span>
                        <span className="text-[10px] font-sans text-[#7A7592] block">
                          Target: ~{p.suggestedPrecisWords}w
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Selected Passage Preview & Start Action */}
          {selectedLibraryPassage && libraryLimits && (
            <div className="bg-[#3B3556] text-white rounded-2xl p-4 sm:p-5 space-y-3 mt-4 shadow-md">
              <div className="flex items-center justify-between border-b border-[#4E4770] pb-2.5 flex-wrap gap-2">
                <div>
                  <span className="text-xs text-[#DCEBFF] font-display font-semibold uppercase tracking-wider block">
                    Selected Passage
                  </span>
                  <h4 className="font-display font-bold text-base text-white">
                    {selectedLibraryPassage.title}
                  </h4>
                </div>
                <div className="text-right font-mono text-xs">
                  <span className="text-[#A09CB3] block">Target Word Band</span>
                  <span className="text-[#4CC38A] font-bold text-sm">
                    {selectedLibraryPassage.precisMinWords || libraryLimits.minAllowedWords} to {selectedLibraryPassage.precisMaxWords || libraryLimits.maxAllowedWords} words
                  </span>
                </div>
              </div>

              {/* Snippet preview */}
              <div className="bg-[#2E2847] p-3 rounded-xl border border-[#4E4770] text-xs text-[#E6E0FF] font-sans leading-relaxed max-h-24 overflow-y-auto">
                {selectedLibraryPassage.passageText.substring(0, 300)}...
              </div>

              <button
                type="button"
                onClick={handleStartLibraryExam}
                className="w-full clay-button bg-[#6F7BF7] hover:bg-[#5D6AE5] text-white font-display font-bold py-3 px-6 rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer text-sm"
              >
                <FileText className="w-4 h-4 text-[#FFF1B8]" />
                <span>Begin Precis Practice with Selected Passage</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

        </div>
      )}

    </div>
  );
}
