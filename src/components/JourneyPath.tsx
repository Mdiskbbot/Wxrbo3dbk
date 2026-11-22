/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { WeekJourneyData } from '../utils/journeyProgress';
import InkyMascot from './InkyMascot';

interface JourneyPathProps {
  weekData: WeekJourneyData;
}

export default function JourneyPath({ weekData }: JourneyPathProps) {
  const [activeTooltipDate, setActiveTooltipDate] = useState<string | null>(null);

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 clay-card border border-[#E6E0FF]/60 relative overflow-visible">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A7592] block font-mono">
            Weekly Habit Trail
          </span>
          <h3 className="text-base sm:text-lg font-bold text-[#3B3556] font-display flex items-center gap-2">
            This Week’s Journey
          </h3>
        </div>

        {/* Weekly Sticker Reward (4+ active days) */}
        {weekData.hasWeeklySticker ? (
          <div className="flex items-center gap-1.5 bg-[#D8F3E6] text-[#227B52] px-3 py-1.5 rounded-2xl sticker-badge rotate-2 animate-in zoom-in duration-200">
            <span className="text-sm">🌟</span>
            <span className="text-xs font-bold font-sans">Week Badge Unlocked!</span>
          </div>
        ) : (
          <div className="text-[11px] font-bold text-[#7A7592] bg-[#F7F5FC] px-2.5 py-1 rounded-xl">
            {weekData.activeDaysCount} / 4 days to star
          </div>
        )}
      </div>

      {/* 7-Stop Path */}
      <div className="relative pt-9 pb-2">
        {/* Subtle connecting road line */}
        <div className="absolute top-14 left-6 right-6 h-1 bg-[#E6E0FF] rounded-full z-0" />

        <div className="relative z-10 grid grid-cols-7 gap-1 sm:gap-2">
          {weekData.days.map((day, idx) => {
            const isSelected = activeTooltipDate === day.dateStr;

            return (
              <div key={day.dateStr} className="flex flex-col items-center relative">
                {/* Inky sitting on today's stop */}
                {day.isToday && (
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                    <InkyMascot
                      mood={day.isDone ? 'happy' : 'pencil'}
                      size="sm"
                      className="scale-75"
                    />
                  </div>
                )}

                {/* Stop button / circle */}
                <button
                  type="button"
                  onClick={() => setActiveTooltipDate(isSelected ? null : day.dateStr)}
                  onMouseEnter={() => setActiveTooltipDate(day.dateStr)}
                  onMouseLeave={() => setActiveTooltipDate(null)}
                  className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-200 cursor-pointer relative ${
                    day.isDone
                      ? 'bg-[#4CC38A] text-white sticker-badge shadow-sm scale-105'
                      : day.isToday
                        ? 'bg-white text-[#6F7BF7] border-2 border-[#6F7BF7] ring-4 ring-[#6F7BF7]/20 font-black'
                        : day.isFuture
                          ? 'bg-[#FFFDF8] text-[#7A7592] border-2 border-dashed border-[#E6E0FF]'
                          : 'bg-[#F7F5FC] text-[#7A7592] border border-[#E6E0FF]'
                  }`}
                  aria-label={`${day.dayName}, ${day.isDone ? 'Answered' : 'Not answered'}`}
                >
                  {day.isDone ? (
                    <span className="text-xs sm:text-sm">✓</span>
                  ) : (
                    <span>{day.dateNum}</span>
                  )}
                </button>

                {/* Day label */}
                <span className={`text-[10px] sm:text-xs font-bold mt-1.5 transition-colors ${
                  day.isToday ? 'text-[#6F7BF7] font-black' : 'text-[#7A7592]'
                }`}>
                  {day.dayShort}
                </span>

                {/* Tooltip on tap/hover */}
                {isSelected && (
                  <div className={`absolute bottom-full mb-2 z-30 bg-[#3B3556] text-white text-[11px] px-2.5 py-1.5 rounded-xl shadow-lg whitespace-nowrap animate-in fade-in zoom-in-95 duration-150 ${
                    idx === 0 ? 'left-0' : idx === 6 ? 'right-0' : 'left-1/2 -translate-x-1/2'
                  }`}>
                    <div className="font-bold">{day.dayName} ({day.dateStr})</div>
                    <div className="text-[10px] text-white/80">
                      {day.count > 0 ? `${day.count} answer${day.count > 1 ? 's' : ''}` : 'No answer written'}
                    </div>
                    {/* Tooltip arrow */}
                    <div className={`absolute -bottom-1 w-2 h-2 bg-[#3B3556] rotate-45 ${
                      idx === 0 ? 'left-4' : idx === 6 ? 'right-4' : 'left-1/2 -translate-x-1/2'
                    }`} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
