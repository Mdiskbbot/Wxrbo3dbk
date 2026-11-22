/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ChevronDown, CheckCircle2, Lock } from 'lucide-react';
import { RankInfo } from '../utils/journeyProgress';
import InkyMascot from './InkyMascot';

interface RankCardProps {
  rankInfo: RankInfo;
  countedCount?: number;
}

export default function RankCard({ rankInfo, countedCount = 0 }: RankCardProps) {
  const [showConfetti, setShowConfetti] = useState(false);
  const [prevCount, setPrevCount] = useState<number | null>(null);
  const [showAllRanks, setShowAllRanks] = useState(true);

  // Detect in-memory rank up
  useEffect(() => {
    if (prevCount !== null && countedCount > prevCount) {
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 1400);
      return () => clearTimeout(timer);
    }
    setPrevCount(countedCount);
  }, [countedCount]);

  const tiers = rankInfo.allTiers || [];

  return (
    <div className="bg-white rounded-3xl p-5 clay-card border border-[#E6E0FF]/60 relative overflow-hidden">
      {/* Confetti celebration on rank up */}
      {showConfetti && (
        <div className="absolute inset-0 pointer-events-none z-30 flex items-center justify-center overflow-hidden">
          <div className="animate-in zoom-in-75 duration-300 flex flex-col items-center bg-[#D8F3E6]/95 border-2 border-white px-5 py-3 rounded-3xl shadow-xl sticker-badge">
            <span className="text-2xl animate-bounce">🎉 ⭐ 🌟</span>
            <span className="font-bold text-xs text-[#227B52] font-display mt-1">Level Progress Logged!</span>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        {/* Left: Sticker Emblem */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-12 h-12 rounded-2xl bg-[#FFE3D3] text-2xl flex items-center justify-center sticker-badge -rotate-3 shrink-0">
            {rankInfo.badge}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold text-[#6F7BF7] bg-[#E6E0FF] px-2 py-0.5 rounded-full font-mono uppercase shrink-0">
                {rankInfo.level > 0 ? `Tier ${rankInfo.level}` : 'Starting'}
              </span>
              <span className="text-xs text-[#7A7592] shrink-0">{countedCount} {countedCount === 1 ? 'Script' : 'Scripts'}</span>
            </div>
            <h4 className="font-bold text-sm sm:text-base text-[#3B3556] font-display mt-0.5 truncate" title={rankInfo.title}>
              {rankInfo.title}
            </h4>
          </div>
        </div>

        {/* Right: Tiny Mascot */}
        <InkyMascot
          mood={countedCount > 0 ? 'happy' : 'sleepy'}
          size="sm"
          className="shrink-0 -mr-1"
        />
      </div>

      {/* Progress to next tier */}
      <div className="mt-4 pt-3 border-t border-[#F1EDF7]">
        <div className="flex flex-wrap justify-between items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#7A7592] mb-1.5">
          <span className="truncate max-w-full">{rankInfo.title}</span>
          <span className="text-[11px] font-mono shrink-0">
            {rankInfo.nextRankTitle 
              ? `${rankInfo.remainingToNext} ${rankInfo.remainingToNext === 1 ? 'answer' : 'answers'} to ${rankInfo.nextRankTitle}`
              : 'Max Tier Achieved ⭐'}
          </span>
        </div>

        {/* Smooth pastel progress bar */}
        <div className="h-2.5 w-full bg-[#F1EDF7] rounded-full overflow-hidden p-0.5">
          <div
            className="h-full bg-gradient-to-r from-[#9CA8FF] via-[#7E8BF9] to-[#6F7BF7] rounded-full transition-all duration-500 ease-out"
            style={{ width: `${rankInfo.percent}%` }}
          />
        </div>

        {/* Expandable Rank Milestones Ladder */}
        {tiers.length > 0 && (
          <div className="mt-3 pt-2 border-t border-[#F1EDF7]">
            <button
              type="button"
              onClick={() => setShowAllRanks(!showAllRanks)}
              className="w-full flex items-center justify-between text-[11px] font-bold text-[#6F7BF7] hover:text-[#5561E5] py-0.5 cursor-pointer transition-colors"
            >
              <span>View All {tiers.length} Rank Levels</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${showAllRanks ? 'rotate-180' : ''}`} />
            </button>

            {showAllRanks && (
              <div className="mt-2.5 space-y-1.5 max-h-60 overflow-y-auto pr-1 animate-in fade-in duration-150">
                {tiers.map((tier, idx) => {
                  const isUnlocked = countedCount >= tier.min;
                  const isCurrent = rankInfo.level === idx + 1;
                  return (
                    <div
                      key={tier.id || idx}
                      className={`flex items-center justify-between px-2.5 py-2 rounded-xl border text-xs transition-all ${
                        isCurrent
                          ? 'bg-[#E6E0FF]/50 border-[#6F7BF7] text-[#3B3556] font-bold'
                          : isUnlocked
                          ? 'bg-[#F7F5FC] border-[#E6E0FF] text-[#3B3556]'
                          : 'bg-white border-[#F1EDF7] text-[#7A7592] opacity-75'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="text-base shrink-0">{tier.badge}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[10px] font-mono uppercase text-[#6F7BF7] font-bold shrink-0">
                              T{idx + 1}
                            </span>
                            <span className="truncate" title={tier.title}>{tier.title}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white border border-[#E6E0FF] text-[#3B3556] font-semibold">
                          {tier.min === 0 ? 'Start (0+)' : `${tier.min}+ Ans`}
                        </span>
                        {isUnlocked ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#227B52] shrink-0" />
                        ) : (
                          <Lock className="w-3 h-3 text-[#7A7592] shrink-0" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

