/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  BarChart3, 
  Calendar, 
  Clock, 
  BookOpen, 
  Zap, 
  Flame, 
  TrendingUp, 
  PieChart, 
  CheckCircle2, 
  Award,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Attempt } from '../types';

interface AnalyticsViewProps {
  userAttempts: Attempt[];
}

export default function AnalyticsView({ userAttempts }: AnalyticsViewProps) {
  const [selectedYear, setSelectedYear] = useState(2026);
  const [selectedMonth, setSelectedMonth] = useState(5); // June (0-indexed is 5)

  // Current date for 2026-06-30
  const referenceDate = new Date('2026-06-30T00:00:00');

  // Include all user attempts in analytics
  const countedAttempts = userAttempts;

  // Basic Stats
  const totalAttemptsCount = countedAttempts.length;
  const totalWordsWritten = countedAttempts.reduce((sum, a) => sum + a.wordCount, 0);
  const totalSecondsSpent = countedAttempts.reduce((sum, a) => sum + a.timeTakenSeconds, 0);
  const averageWpm = totalAttemptsCount > 0 
    ? Math.round(countedAttempts.reduce((sum, a) => sum + (a.wpm || 0), 0) / totalAttemptsCount) 
    : 0;

  const totalMinutesSpent = Math.round(totalSecondsSpent / 60);

  // Longest session word count
  const longestSessionWords = totalAttemptsCount > 0 ? Math.max(...countedAttempts.map(a => a.wordCount)) : 0;
  
  // Tag frequencies
  const tagsList = ['ESI', 'FM', 'English Writing Skills', 'Essay', 'Current Affairs'];
  const tagCounts = tagsList.reduce((acc, tag) => {
    acc[tag] = countedAttempts.filter(a => a.tag === tag).length;
    return acc;
  }, {} as Record<string, number>);

  // Writing Speed Breakdown (WPM ranges)
  const speedBreakdown = {
    slow: countedAttempts.filter(a => (a.wpm || 0) < 15).length,
    medium: countedAttempts.filter(a => (a.wpm || 0) >= 15 && (a.wpm || 0) < 25).length,
    fast: countedAttempts.filter(a => (a.wpm || 0) >= 25).length,
  };

  // Build a heatmap structure for June 2026
  // Generate list of days in June 2026 (30 days)
  const juneDays = Array.from({ length: 30 }, (_, i) => {
    const dayNum = i + 1;
    const dateStr = `2026-06-${dayNum.toString().padStart(2, '0')}`;
    const dayAttempts = countedAttempts.filter(a => {
      const attDate = new Date(a.submittedAt);
      return attDate.getFullYear() === 2026 && attDate.getMonth() === 5 && attDate.getDate() === dayNum;
    });

    const wordsWritten = dayAttempts.reduce((sum, a) => sum + a.wordCount, 0);
    return {
      dayNum,
      dateStr,
      attemptsCount: dayAttempts.length,
      wordsWritten
    };
  });

  // Calculate Streak
  const getStreak = () => {
    if (countedAttempts.length === 0) return 0;
    const dates = countedAttempts.map(a => new Date(a.submittedAt).toDateString());
    const uniqueDates = Array.from(new Set(dates)).map(d => new Date(d));
    uniqueDates.sort((a, b) => b.getTime() - a.getTime()); // reverse sort (today first)
    
    let streak = 0;
    let expectedDate = new Date(); // start checking from today
    expectedDate.setHours(0,0,0,0);
    
    // Check if the most recent attempt was today or yesterday
    const firstAttemptDate = uniqueDates[0];
    if (!firstAttemptDate) return 0;
    firstAttemptDate.setHours(0,0,0,0);
    
    const diffTime = expectedDate.getTime() - firstAttemptDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays > 1) return 0;

    expectedDate = firstAttemptDate;
    streak = 1;

    for (let i = 1; i < uniqueDates.length; i++) {
      const nextDate = uniqueDates[i];
      nextDate.setHours(0,0,0,0);
      const dayDiff = (expectedDate.getTime() - nextDate.getTime()) / (1000 * 60 * 60 * 24);
      if (dayDiff === 1) {
        streak++;
        expectedDate = nextDate;
      } else if (dayDiff > 1) {
        break;
      }
    }
    return streak;
  };

  const currentStreak = getStreak();

  return (
    <div id="analytics-view-container" className="space-y-6">
      
      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1 */}
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5 fill-orange-600" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] text-slate-400 font-bold uppercase block truncate">Current Streak</span>
            <span className="text-lg xl:text-xl font-extrabold text-slate-900 block mt-0.5 truncate">{currentStreak} Days</span>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] text-slate-400 font-bold uppercase block truncate">Total Words</span>
            <span className="text-lg xl:text-xl font-extrabold text-slate-900 block mt-0.5 truncate">{totalWordsWritten.toLocaleString()}</span>
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] text-slate-400 font-bold uppercase block truncate">Time Practiced</span>
            <span className="text-lg xl:text-xl font-extrabold text-slate-900 block mt-0.5 truncate">{totalMinutesSpent} Mins</span>
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] text-slate-400 font-bold uppercase block truncate">Avg Speed</span>
            <span className="text-lg xl:text-xl font-extrabold text-slate-900 block mt-0.5 truncate">{averageWpm} WPM</span>
          </div>
        </div>

        {/* Card 5 */}
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] text-slate-400 font-bold uppercase block truncate">Longest Script</span>
            <span className="text-lg xl:text-xl font-extrabold text-slate-900 block mt-0.5 truncate">{longestSessionWords} Words</span>
          </div>
        </div>
      </div>

      {/* Main Charts area */}
      <div className="grid md:grid-cols-3 gap-6">
        
        {/* Heatmap Section */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs md:col-span-2">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4.5 h-4.5 text-blue-800" />
              <h4 className="font-bold text-slate-900 text-sm uppercase tracking-wide">Practice Heatmap (June 2026)</h4>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">Reference Time: June 2026</span>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed mb-4">
            Below is your practice consistency grid. Deep blue squares represent active days with heavy word counts written.
          </p>

          {/* June 2026 Grid: Starts on a Monday */}
          {/* S M T W T F S */}
          <div className="grid grid-cols-7 gap-2 max-w-md mx-auto text-center">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
              <span key={day} className="text-[9px] font-mono font-bold text-slate-400 uppercase">{day}</span>
            ))}

            {/* Empty boxes for days before Monday (June 1st 2026 is a Monday) */}
            {/* June 1 2026 is Monday, so no offsets needed! */}

            {juneDays.map(day => {
              // Decide intensity colors
              let bgClass = 'bg-slate-100 border-slate-200';
              let textClass = 'text-slate-400';
              if (day.wordsWritten > 0) {
                textClass = 'text-white font-bold';
                if (day.wordsWritten < 300) bgClass = 'bg-blue-300 border-blue-400 text-blue-900';
                else if (day.wordsWritten < 600) bgClass = 'bg-blue-600 border-blue-700';
                else bgClass = 'bg-blue-900 border-blue-950';
              }

              return (
                <div
                  key={day.dayNum}
                  className={`aspect-square rounded border flex flex-col items-center justify-center p-1 relative group cursor-help transition-all ${bgClass}`}
                  title={`${day.wordsWritten} words written across ${day.attemptsCount} attempts`}
                >
                  <span className={`text-[10px] ${textClass}`}>{day.dayNum}</span>
                  {day.attemptsCount > 0 && (
                    <span className="absolute bottom-0.5 right-0.5 w-1.5 h-1.5 bg-amber-400 rounded-full"></span>
                  )}

                  {/* Tooltip on hover */}
                  <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[9px] py-1 px-2 rounded whitespace-nowrap shadow z-50">
                    {day.dateStr}: {day.wordsWritten} words ({day.attemptsCount} items)
                  </div>
                </div>
              );
            })}
          </div>

          {/* Heatmap Legend */}
          <div className="flex items-center justify-center gap-4 text-[10px] font-mono text-slate-400 mt-6 pt-3 border-t border-slate-100">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-slate-100 rounded border border-slate-200 inline-block"></span> 0 words
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-blue-300 rounded border border-blue-400 inline-block"></span> 1 - 300 words
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-blue-600 rounded border border-blue-700 inline-block"></span> 301 - 600 words
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-blue-900 rounded border border-blue-950 inline-block"></span> 600+ words
            </span>
          </div>
        </div>

        {/* Section Classification Analysis */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
          <div className="border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
            <PieChart className="w-4.5 h-4.5 text-blue-800" />
            <h4 className="font-bold text-slate-900 text-sm uppercase tracking-wide">Category Distribution</h4>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed mb-4">
            Practice distribution across your RBI Grade B descriptive subject categories.
          </p>

          <div className="space-y-3">
            {tagsList.map(tag => {
              const count = tagCounts[tag] || 0;
              const percent = totalAttemptsCount > 0 ? Math.round((count / totalAttemptsCount) * 100) : 0;
              
              return (
                <div key={tag}>
                  <div className="flex justify-between items-center text-[11px] mb-1">
                    <span className="font-semibold text-slate-700">{tag}</span>
                    <span className="text-slate-500 font-mono">{count} ({percent}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded overflow-hidden">
                    <div 
                      className="bg-blue-800 h-full rounded transition-all duration-500" 
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Writing Speed Breakdown Panel */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
        <div className="border-b border-slate-100 pb-3 mb-4 flex items-center gap-2">
          <TrendingUp className="w-4.5 h-4.5 text-blue-800" />
          <h4 className="font-bold text-slate-900 text-sm uppercase tracking-wide">Writing Speed Breakdown (WPM Metric)</h4>
        </div>

        <p className="text-[11px] text-slate-500 leading-relaxed mb-4">
          A high-contrast analysis of your keyboard proficiency under constraints. The recommended minimum descriptive writing speed is 20 WPM to comfortably complete the answers.
        </p>

        <div className="grid sm:grid-cols-3 gap-6 text-center">
          {/* Speed range 1 */}
          <div className="bg-red-50/50 border border-red-100 p-4 rounded-lg">
            <span className="text-[10px] text-red-500 font-bold uppercase block tracking-wider">Sub-optimal (&lt; 15 WPM)</span>
            <span className="text-2xl font-black text-red-800 block mt-2">{speedBreakdown.slow} attempts</span>
            <p className="text-[10px] text-slate-400 mt-2">Stamina adjustments and key-placement memory needed.</p>
          </div>

          {/* Speed range 2 */}
          <div className="bg-amber-50/50 border border-amber-100 p-4 rounded-lg">
            <span className="text-[10px] text-amber-600 font-bold uppercase block tracking-wider">Acceptable (15 - 25 WPM)</span>
            <span className="text-2xl font-black text-amber-800 block mt-2">{speedBreakdown.medium} attempts</span>
            <p className="text-[10px] text-slate-400 mt-2">Meets baseline requirements but has room for formatting buffers.</p>
          </div>

          {/* Speed range 3 */}
          <div className="bg-emerald-50/50 border border-emerald-100 p-4 rounded-lg">
            <span className="text-[10px] text-emerald-600 font-bold uppercase block tracking-wider">Target Proficient (25+ WPM)</span>
            <span className="text-2xl font-black text-emerald-800 block mt-2">{speedBreakdown.fast} attempts</span>
            <p className="text-[10px] text-slate-400 mt-2">Excellent performance. Focus on structural content and quality references.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
