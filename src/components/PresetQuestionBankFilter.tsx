/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Search, X, Check, ChevronDown, ChevronUp, Sparkles, RotateCcw } from 'lucide-react';
import { PresetQuestion, Attempt } from '../types';

export interface PresetQuestionBankFilterProps {
  presetQuestions: PresetQuestion[];
  selectedPresetId: string;
  onSelectPreset: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  userAttempts?: Attempt[];
  children?: React.ReactNode;
}

const STANDARD_TAGS = ['ESI', 'FM', 'English', 'Essay', 'General'] as const;
const PAGE_SIZE = 20;

/**
 * Display-only mapping from a question's existing syllabus tag to a chip label.
 * Questions with no tag or an unknown tag appear under "General".
 */
export function deriveDisplayTag(rawTag?: string): string {
  if (!rawTag || !rawTag.trim()) return 'General';
  const trimmed = rawTag.trim();
  const lower = trimmed.toLowerCase();

  if (
    lower === 'esi' ||
    lower.includes('economic') ||
    lower.includes('social issue') ||
    lower.includes('(esi)')
  ) {
    return 'ESI';
  }

  if (
    lower === 'fm' ||
    lower.includes('finance') ||
    lower.includes('financial') ||
    lower.includes('management') ||
    lower.includes('(fm)')
  ) {
    return 'FM';
  }

  if (
    lower === 'english' ||
    lower.includes('english') ||
    lower.includes('writing skill') ||
    lower.includes('comprehension')
  ) {
    return 'English';
  }

  if (lower === 'essay' || lower.includes('essay')) {
    return 'Essay';
  }

  if (
    lower === 'general' ||
    lower.includes('general') ||
    lower.includes('current affairs') ||
    lower === 'unknown' ||
    lower === 'other' ||
    lower === 'misc' ||
    lower === 'none' ||
    lower === 'n/a'
  ) {
    return 'General';
  }

  return 'General';
}

export default function PresetQuestionBankFilter({
  presetQuestions,
  selectedPresetId,
  onSelectPreset,
  userAttempts,
  children
}: PresetQuestionBankFilterProps) {
  const [activeTag, setActiveTag] = useState<string>('all');
  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [expandedRowIds, setExpandedRowIds] = useState<Record<string, boolean>>({});
  const [isListOpen, setIsListOpen] = useState<boolean>(true);
  const [isClassicOpen, setIsClassicOpen] = useState<boolean>(false);

  // 150ms debounce for search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 150);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Reset pagination count when filter or debounced search changes
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeTag, debouncedSearch]);

  // Ensure list opens automatically if selection is cleared
  useEffect(() => {
    if (!selectedPresetId) {
      setIsListOpen(true);
    }
  }, [selectedPresetId]);

  // Precompute display tags and original 1-based index for every question
  const enrichedQuestions = useMemo(() => {
    return (presetQuestions || []).map((q, index) => {
      const displayTag = deriveDisplayTag(q.tag);
      const syllabusFull =
        displayTag === 'ESI'
          ? 'economic and social issues'
          : displayTag === 'FM'
            ? 'finance and management'
            : displayTag === 'English'
              ? 'english writing skills'
              : displayTag === 'Essay'
                ? 'essay practice'
                : 'general awareness';
      const searchable = `${q.question || ''} ${q.tag || ''} ${displayTag} ${syllabusFull} ${q.marks} ${q.marks}m ${q.marks} marks`.toLowerCase();

      return {
        item: q,
        index: index + 1,
        displayTag,
        searchable
      };
    });
  }, [presetQuestions]);

  // Live tag counts and ordered chip list
  const { chipList, totalCount } = useMemo(() => {
    const counts: Record<string, number> = {};
    STANDARD_TAGS.forEach(t => {
      counts[t] = 0;
    });

    enrichedQuestions.forEach(({ displayTag }) => {
      counts[displayTag] = (counts[displayTag] || 0) + 1;
    });

    const extraTags = Object.keys(counts).filter(
      t => !(STANDARD_TAGS as readonly string[]).includes(t) && counts[t] > 0
    );

    const chips = [
      { key: 'all', label: 'All Tags', count: enrichedQuestions.length },
      ...STANDARD_TAGS.map(t => ({ key: t, label: t, count: counts[t] || 0 })),
      ...extraTags.map(t => ({ key: t, label: t, count: counts[t] }))
    ];

    return { chipList: chips, totalCount: enrichedQuestions.length };
  }, [enrichedQuestions]);

  // Combined filter: Tag chip + multi-word AND search
  const filteredQuestions = useMemo(() => {
    const queryWords = debouncedSearch
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);

    return enrichedQuestions.filter(({ displayTag, searchable }) => {
      if (activeTag !== 'all' && displayTag !== activeTag) {
        return false;
      }
      if (queryWords.length > 0) {
        const matchesAllWords = queryWords.every(word => searchable.includes(word));
        if (!matchesAllWords) return false;
      }
      return true;
    });
  }, [enrichedQuestions, activeTag, debouncedSearch]);

  // Paginated slice (20 results at a time)
  const visibleQuestions = useMemo(() => {
    return filteredQuestions.slice(0, visibleCount);
  }, [filteredQuestions, visibleCount]);

  // Currently selected question metadata
  const selectedEntry = useMemo(() => {
    if (!selectedPresetId) return null;
    return enrichedQuestions.find(e => e.item.id === selectedPresetId) || null;
  }, [enrichedQuestions, selectedPresetId]);

  // Read-only set of normalized question texts already practiced by the candidate in memory
  const practicedSet = useMemo(() => {
    const set = new Set<string>();
    (userAttempts || []).forEach(a => {
      if (a && a.question) {
        set.add(a.question.trim().toLowerCase());
      }
    });
    return set;
  }, [userAttempts]);

  // Trigger existing dropdown's exact handler
  const triggerSelectQuestion = useCallback(
    (id: string) => {
      const syntheticEvent = {
        target: { value: id },
        currentTarget: { value: id }
      } as unknown as React.ChangeEvent<HTMLSelectElement>;
      onSelectPreset(syntheticEvent);
      if (id) {
        setIsListOpen(false);
      }
    },
    [onSelectPreset]
  );

  const handleClearSearch = useCallback(() => {
    setSearchInput('');
    setDebouncedSearch('');
  }, []);

  const handleClearFilters = useCallback(() => {
    setActiveTag('all');
    setSearchInput('');
    setDebouncedSearch('');
  }, []);

  const toggleExpandRow = useCallback((id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedRowIds(prev => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const getTagBadgeClasses = (tag: string) => {
    switch (tag) {
      case 'ESI':
        return 'bg-[#E6E0FF] text-[#52449E]';
      case 'FM':
        return 'bg-[#DCEBFF] text-[#2B5B84]';
      case 'English':
        return 'bg-[#D8F3E6] text-[#1E7048]';
      case 'Essay':
        return 'bg-[#FFF1B8] text-[#856404]';
      default:
        return 'bg-[#F1EDF7] text-[#5F587A]';
    }
  };

  return (
    <div className="pqb-filter-root min-w-0 max-w-full space-y-2.5">
      {/* Compact Selected Question Card (shown when a question is selected) */}
      {selectedEntry && (
        <div className="pqb-selected-card bg-[#F7F5FC] border-2 border-[#6F7BF7] rounded-2xl p-3.5 shadow-2xs transition-all">
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="pqb-selected-badge inline-flex items-center gap-1 text-[10px] font-display font-bold uppercase tracking-wider bg-[#6F7BF7] text-white px-2 py-0.5 rounded-lg">
                  <Check className="w-3 h-3 stroke-[2.5]" />
                  Selected Question
                </span>
                <span
                  data-tag={selectedEntry.displayTag}
                  className={`pqb-tag-pill text-[10px] font-display font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg ${getTagBadgeClasses(
                    selectedEntry.displayTag
                  )}`}
                >
                  {selectedEntry.displayTag}
                </span>
                <span className="pqb-marks-pill text-[10px] font-mono font-bold bg-white border border-[#E6E0FF] text-[#3B3556] px-2 py-0.5 rounded-lg">
                  {selectedEntry.item.marks} Marks
                  <span className="sd-only-inline"> · {selectedEntry.item.marks === 10 ? '400 words' : '600 words'}</span>
                </span>
              </div>
              <p className="pqb-selected-text text-xs sm:text-sm font-medium text-[#3B3556] leading-relaxed break-words">
                <span className="font-mono font-bold text-[#6F7BF7] mr-1">
                  Q{selectedEntry.index}.
                </span>
                {selectedEntry.item.question}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsListOpen(prev => !prev)}
              aria-expanded={isListOpen}
              className="pqb-change-btn shrink-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-white hover:bg-[#E6E0FF]/60 text-[#6F7BF7] border border-[#6F7BF7]/40 font-display font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F7BF7]"
            >
              <span>Change</span>
              {isListOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Main Filterable Question Browser */}
      {isListOpen && (
        <div className="pqb-browser-panel bg-[#FFFDF8] border border-[#E6E0FF] rounded-2xl p-3 sm:p-3.5 space-y-3 min-w-0 max-w-full">
          {/* 1. Horizontal Tag Filter Chips */}
          <div
            role="tablist"
            aria-label="Filter questions by syllabus tag"
            className="pqb-chip-row flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 min-w-0 max-w-full"
          >
            {chipList.map(chip => {
              const isSelected = activeTag === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  role="tab"
                  data-tag={chip.key}
                  aria-selected={isSelected}
                  onClick={() => setActiveTag(chip.key)}
                  className={`pqb-tag-chip shrink-0 whitespace-nowrap min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-display font-bold transition-all flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F7BF7] ${
                    isSelected
                      ? 'bg-[#6F7BF7] text-white shadow-xs'
                      : 'bg-white border border-[#EBE7F5] text-[#5F587A] hover:text-[#3B3556] hover:bg-[#F7F5FC]'
                  }`}
                >
                  <span>{chip.label}</span>
                  <span
                    className={`pqb-chip-count text-[10px] font-mono px-1.5 py-0.5 rounded-full font-bold ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-[#F7F5FC] text-[#7A7592]'
                    }`}
                  >
                    {chip.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 2. Search Input Box */}
          <div className="pqb-search-wrap relative min-w-0">
            <Search className="w-4 h-4 text-[#A09CB3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              placeholder="Search questions by topic, keywords, or syllabus tags..."
              aria-label="Search questions by topic, keywords, or syllabus tags"
              className="pqb-search-input w-full min-h-[44px] bg-white border border-[#E4DEF8] rounded-xl pl-9 pr-11 py-2 text-xs sm:text-sm text-[#3B3556] placeholder-[#A09CB3] focus:outline-none focus:ring-2 focus:ring-[#6F7BF7]/30 focus:border-[#6F7BF7] transition-all"
            />
            {searchInput && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search query"
                className="pqb-search-clear absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#7A7592] hover:text-[#3B3556] rounded-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F7BF7]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* 3. Result Count Bar */}
          <div className="pqb-status-bar flex items-center justify-between gap-2 px-1 text-[11px] text-[#7A7592]">
            <span className="font-semibold">
              Showing {filteredQuestions.length} of {totalCount} questions
            </span>
            {(activeTag !== 'all' || searchInput.trim() !== '') && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="pqb-inline-reset text-[#6F7BF7] hover:underline font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F7BF7] rounded px-1"
              >
                Reset filters
              </button>
            )}
          </div>

          {/* 4. Scrollable Results List or Empty State */}
          {filteredQuestions.length === 0 ? (
            <div className="pqb-empty-state p-6 text-center bg-white border border-[#EBE7F5] rounded-2xl space-y-2.5">
              <p className="text-xs sm:text-sm font-display font-bold text-[#3B3556]">
                No questions match. Try another tag or keyword.
              </p>
              <button
                type="button"
                onClick={handleClearFilters}
                className="pqb-clear-filters-btn inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#E6E0FF] hover:bg-[#6F7BF7] text-[#3B3556] hover:text-white font-display font-bold text-xs transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F7BF7]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear filters</span>
              </button>
            </div>
          ) : (
            <div
              role="listbox"
              aria-label="Preset questions list"
              className="pqb-results-list space-y-2 max-h-[320px] overflow-y-auto pr-0.5"
            >
              {visibleQuestions.map(({ item, index, displayTag }) => {
                const isSelected = selectedPresetId === item.id;
                const isExpanded = Boolean(expandedRowIds[item.id]) || isSelected;
                const isLongText = item.question.length > 125;
                const isPracticed = practicedSet.has((item.question || '').trim().toLowerCase());

                return (
                  <div
                    key={item.id}
                    role="option"
                    data-tag={displayTag}
                    aria-selected={isSelected}
                    tabIndex={0}
                    onClick={() => triggerSelectQuestion(item.id)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        triggerSelectQuestion(item.id);
                      }
                    }}
                    className={`pqb-result-row group w-full min-h-[44px] p-3 rounded-2xl border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F7BF7] ${
                      isSelected
                        ? 'bg-[#E6E0FF]/50 border-[#6F7BF7] ring-2 ring-[#6F7BF7]/20 shadow-2xs'
                        : 'bg-white border-[#EBE7F5] hover:border-[#D6D0EB] hover:bg-[#FAF9FF]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1 space-y-1">
                        <p
                          className={`pqb-row-question text-xs sm:text-sm font-medium text-[#3B3556] leading-snug break-words ${
                            isExpanded ? '' : 'line-clamp-2'
                          }`}
                        >
                          <span className="font-mono font-bold text-[#6F7BF7] mr-1">
                            Q{index}.
                          </span>
                          {item.question}
                        </p>

                        {isLongText && !isSelected && (
                          <button
                            type="button"
                            onClick={e => toggleExpandRow(item.id, e)}
                            className="pqb-expand-btn inline-flex items-center gap-0.5 text-[11px] font-bold text-[#6F7BF7] hover:underline py-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F7BF7] rounded"
                          >
                            {isExpanded ? (
                              <span>Show less</span>
                            ) : (
                              <>
                                <span className="sd-hide-when-active">Tap to expand</span>
                                <span className="sd-only-inline">Read full question</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      <div className="pqb-row-pills flex items-center gap-1.5 shrink-0 pt-0.5 flex-wrap justify-end">
                        {isPracticed && (
                          <span
                            title="You have already practiced this question"
                            className="sd-only-inline text-[10px] font-bold bg-[#E6F6EF] text-[#166544] border border-[#22A06B]/30 px-2 py-0.5 rounded-lg"
                          >
                            ✓ Practiced
                          </span>
                        )}
                        <span
                          data-tag={displayTag}
                          className={`pqb-row-tag text-[10px] font-display font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg ${getTagBadgeClasses(
                            displayTag
                          )}`}
                        >
                          {displayTag}
                        </span>
                        <span className="pqb-row-marks text-[10px] font-mono font-bold bg-[#F7F5FC] border border-[#E6E0FF] text-[#3B3556] px-2 py-0.5 rounded-lg">
                          {item.marks}<span className="sd-only-inline"> marks</span>
                        </span>
                        {isSelected && (
                          <span
                            aria-label="Selected"
                            className="pqb-row-check w-5 h-5 rounded-full bg-[#6F7BF7] text-white flex items-center justify-center shrink-0"
                          >
                            <Check className="w-3 h-3 stroke-[2.5]" />
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* 5. Show More Pagination Button */}
              {filteredQuestions.length > visibleCount && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(prev => prev + PAGE_SIZE)}
                  className="pqb-show-more-btn w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-white hover:bg-[#F7F5FC] border border-[#E6E0FF] text-[#6F7BF7] font-display font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F7BF7]"
                >
                  <span>
                    Show more ({filteredQuestions.length - visibleCount} remaining)
                  </span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. Collapsed Classic Dropdown Fallback */}
      {children && (
        <div className="pqb-classic-fallback pt-0.5">
          <button
            type="button"
            onClick={() => setIsClassicOpen(prev => !prev)}
            aria-expanded={isClassicOpen}
            className="pqb-classic-toggle min-h-[44px] px-2.5 py-1.5 rounded-xl text-[11px] font-display font-semibold text-[#7A7592] hover:text-[#3B3556] hover:bg-[#F7F5FC] inline-flex items-center gap-1.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F7BF7]"
          >
            {isClassicOpen ? (
              <ChevronUp className="w-3.5 h-3.5 text-[#6F7BF7]" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[#7A7592]" />
            )}
            <span>Use classic dropdown</span>
          </button>

          {isClassicOpen && (
            <div className="pqb-classic-container mt-1.5 min-w-0">
              {children}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
