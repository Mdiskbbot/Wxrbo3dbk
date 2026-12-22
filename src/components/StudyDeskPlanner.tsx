/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Purely presentational Study Desk sub-components (read-only from in-memory props).
 * Automatically hidden when USE_STUDY_DESK_UI is false (outside .sd-theme).
 */

import React, { useMemo } from 'react';
import { Attempt } from '../types';
import { QuestItem, WeekJourneyData } from '../utils/journeyProgress';
import { deriveDisplayTag } from './PresetQuestionBankFilter';

interface StudyDeskStepperProps {
  hasQuestion: boolean;
  hasOptions: boolean;
}

export function StudyDeskStepper({ hasQuestion, hasOptions }: StudyDeskStepperProps) {
  return (
    <div className="sd-only">
      <div className="sd-stepper-bar" role="list" aria-label="Practice setup steps">
        <div
          role="listitem"
          className={`sd-step-node ${hasQuestion ? 'is-done' : 'is-active'}`}
        >
          <span className="sd-step-circle" aria-hidden="true">
            {hasQuestion ? '✓' : '1'}
          </span>
          <span>1. Choose question</span>
        </div>

        <div className={`sd-step-line ${hasQuestion ? 'is-done' : ''}`} aria-hidden="true" />

        <div
          role="listitem"
          className={`sd-step-node ${hasQuestion && hasOptions ? 'is-done' : hasQuestion ? 'is-active' : ''}`}
        >
          <span className="sd-step-circle" aria-hidden="true">
            {hasQuestion && hasOptions ? '✓' : '2'}
          </span>
          <span>2. Set options</span>
        </div>

        <div className={`sd-step-line ${hasQuestion && hasOptions ? 'is-done' : ''}`} aria-hidden="true" />

        <div
          role="listitem"
          className={`sd-step-node ${hasQuestion ? 'is-active' : ''}`}
        >
          <span className="sd-step-circle" aria-hidden="true">
            3
          </span>
          <span>3. Begin</span>
        </div>
      </div>
    </div>
  );
}

interface StudyDeskOptionSummaryProps {
  marks: 10 | 15;
  isFreeStyle: boolean;
  isFreeWords: boolean;
  customTag: string;
}

export function StudyDeskOptionSummary({
  marks,
  isFreeStyle,
  isFreeWords,
  customTag
}: StudyDeskOptionSummaryProps) {
  const wordsLabel = isFreeWords ? 'Free words' : marks === 10 ? '400 words' : '600 words';
  const timeLabel = isFreeStyle ? 'Stopwatch (00:00+)' : marks === 10 ? '20:00' : '30:00';
  const displaySubject = deriveDisplayTag(customTag);

  return (
    <div className="sd-only">
      <div className="sd-summary-strip" aria-label="Current practice configuration summary">
        <span className="text-xs font-semibold text-[#5E6675]">Selected setup:</span>
        <span className="font-mono text-xs font-bold text-[#26324B]">
          {marks} marks · {wordsLabel} · {timeLabel} · {displaySubject}
        </span>
      </div>
    </div>
  );
}

interface StudyDeskPlannerPanelProps {
  quests: QuestItem[];
  onTriggerQuest: (quest: QuestItem) => void;
  weekData: WeekJourneyData;
  userAttempts: Attempt[];
}

const SUBJECT_SHELF_CONFIG = [
  { key: 'ESI', label: 'ESI', fullName: 'Economic & Social Issues', color: '#5B6CFF', bg: '#EEF0FF', textColor: '#2F3EBF' },
  { key: 'FM', label: 'FM', fullName: 'Finance & Management', color: '#14A38B', bg: '#E6F7F4', textColor: '#0C6B5B' },
  { key: 'English', label: 'English', fullName: 'English Writing Skills', color: '#F59E0B', bg: '#FEF5E6', textColor: '#945600' },
  { key: 'Essay', label: 'Essay', fullName: 'Essay Practice', color: '#8B5CF6', bg: '#F3EEFF', textColor: '#592EC2' }
] as const;

export default function StudyDeskPlannerPanel({
  quests,
  onTriggerQuest,
  weekData,
  userAttempts
}: StudyDeskPlannerPanelProps) {
  // Read-only tally of written answers per subject tag from in-memory attempts
  const subjectCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ESI: 0,
      FM: 0,
      English: 0,
      Essay: 0
    };
    (userAttempts || []).forEach(attempt => {
      if (attempt.attemptType === 'precis' || attempt.tag?.toLowerCase() === 'precis') {
        counts.English += 1;
        return;
      }
      const mapped = deriveDisplayTag(attempt.tag);
      if (mapped in counts) {
        counts[mapped] += 1;
      } else {
        counts.ESI += 1;
      }
    });
    const maxCount = Math.max(1, ...Object.values(counts));
    return { counts, maxCount };
  }, [userAttempts]);

  return (
    <div className="sd-only space-y-5">
      {/* 1. TODAY'S PLAN (3 Checklist Rows with Existing Action Handlers) */}
      <section className="sd-planner-card" aria-labelledby="sd-todays-plan-heading">
        <div className="flex items-center justify-between border-b border-[#E7E1D3] pb-3 mb-3.5">
          <div>
            <span className="sd-section-kicker block">Study Planner</span>
            <h3 id="sd-todays-plan-heading" className="text-base font-bold text-[#26324B] mt-0.5">
              Today’s plan
            </h3>
          </div>
          <span className="text-xs font-mono font-bold text-[#22A06B] bg-[#E6F6EF] px-2.5 py-1 rounded-lg">
            {quests.filter(q => q.isDone).length} / {quests.length} done
          </span>
        </div>

        <div className="space-y-2.5">
          {quests.map(quest => (
            <div
              key={quest.id}
              className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                quest.isDone
                  ? 'bg-[#F6FBF8] border-[#CBEAD9]'
                  : 'bg-[#FBF8F1] border-[#E7E1D3]'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    quest.isDone
                      ? 'bg-[#22A06B] text-white'
                      : 'bg-white border border-[#D6CEBC] text-[#5E6675]'
                  }`}
                >
                  {quest.isDone ? '✓' : ''}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-xs sm:text-sm font-bold leading-snug ${
                    quest.isDone ? 'text-[#166544] line-through' : 'text-[#26324B]'
                  }`}>
                    {quest.title}
                  </p>
                  <p className="text-xs text-[#5E6675] mt-0.5 leading-snug">
                    {quest.subtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onTriggerQuest(quest)}
                disabled={quest.isDone}
                className={`shrink-0 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  quest.isDone
                    ? 'bg-[#E6F6EF] text-[#166544] cursor-default'
                    : 'bg-white hover:bg-[#EEF0FF] text-[#4F5BD5] border border-[#D6CEBC] shadow-2xs active:scale-95'
                }`}
              >
                {quest.isDone ? 'Completed' : quest.actionText}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 2. WEEK TRAIL (Compact 7-Day Row of Dots with Today Highlighted) */}
      <section className="sd-planner-card" aria-labelledby="sd-week-trail-heading">
        <div className="flex items-center justify-between border-b border-[#E7E1D3] pb-3 mb-3.5">
          <div>
            <span className="sd-section-kicker block">Consistency</span>
            <h3 id="sd-week-trail-heading" className="text-base font-bold text-[#26324B] mt-0.5">
              Week trail
            </h3>
          </div>
          <span className="text-xs font-semibold text-[#5E6675] bg-[#FBF8F1] border border-[#E7E1D3] px-2.5 py-1 rounded-lg">
            {weekData.activeDaysCount} of 7 days active
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center">
          {weekData.days.map(day => (
            <div key={day.dateStr} className="flex flex-col items-center gap-1.5">
              <span className={`text-[11px] font-semibold ${
                day.isToday ? 'text-[#4F5BD5] font-bold' : 'text-[#5E6675]'
              }`}>
                {day.dayShort}
              </span>
              <div
                title={`${day.dayName} (${day.dateStr}): ${day.count > 0 ? `${day.count} written` : 'Rest / pending'}`}
                aria-label={`${day.dayName}: ${day.isDone ? 'Completed' : day.isToday ? 'Today' : 'Pending'}`}
                className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-mono font-bold transition-all ${
                  day.isDone
                    ? 'bg-[#22A06B] text-white shadow-2xs'
                    : day.isToday
                      ? 'bg-[#FFF9D6] text-[#26324B] border-2 border-[#4F5BD5] ring-2 ring-[#4F5BD5]/15'
                      : 'bg-[#FBF8F1] text-[#5E6675] border border-[#E7E1D3]'
                }`}
              >
                {day.isDone ? '✓' : day.dateNum}
              </div>
              <span className="text-[10px] font-bold text-[#4F5BD5] h-3">
                {day.isToday ? 'Today' : ''}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 3. SUBJECT SHELF (Colored Bars per Subject Tag) */}
      <section className="sd-planner-card" aria-labelledby="sd-subject-shelf-heading">
        <div className="flex items-center justify-between border-b border-[#E7E1D3] pb-3 mb-3.5">
          <div>
            <span className="sd-section-kicker block">Topic Balance</span>
            <h3 id="sd-subject-shelf-heading" className="text-base font-bold text-[#26324B] mt-0.5">
              Subject shelf
            </h3>
          </div>
          <span className="text-xs font-mono font-semibold text-[#5E6675]">
            {userAttempts.length} total
          </span>
        </div>

        <div className="space-y-3">
          {SUBJECT_SHELF_CONFIG.map(subj => {
            const count = subjectCounts.counts[subj.key] || 0;
            const widthPct = count === 0 ? 4 : Math.max(10, Math.round((count / subjectCounts.maxCount) * 100));

            return (
              <div key={subj.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="px-2 py-0.5 rounded-md font-bold text-[11px]"
                      style={{ backgroundColor: subj.bg, color: subj.textColor }}
                    >
                      {subj.label}
                    </span>
                    <span className="text-[#5E6675] font-medium truncate">
                      {subj.fullName}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-[#26324B]">
                    {count} {count === 1 ? 'answer' : 'answers'}
                  </span>
                </div>

                <div className="h-2 w-full bg-[#FBF8F1] border border-[#E7E1D3] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: subj.color,
                      opacity: count === 0 ? 0.25 : 1
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
