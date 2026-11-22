/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { QuestItem } from '../utils/journeyProgress';
import { Check } from 'lucide-react';

interface QuestsCardProps {
  quests: QuestItem[];
  onTriggerQuest: (quest: QuestItem) => void;
}

export default function QuestsCard({ quests, onTriggerQuest }: QuestsCardProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A7592] font-mono">
          Daily Inspiration
        </span>
        <span className="text-[11px] text-[#7A7592]">Gentle goals</span>
      </div>

      {/* Horizontal scroll on mobile, 3-col grid on PC */}
      <div className="flex md:grid md:grid-cols-3 gap-3 overflow-x-auto md:overflow-visible pb-2 pt-1 no-scrollbar scroll-smooth">
        {quests.map((quest, idx) => {
          const pastelColors = [
            'bg-[#FFE3D3] border-[#FFD2C0]',
            'bg-[#E6E0FF] border-[#D9D1FC]',
            'bg-[#DCEBFF] border-[#CCE0FC]'
          ];
          const colorClass = pastelColors[idx % pastelColors.length];

          return (
            <div
              key={quest.id}
              className={`min-w-[210px] sm:min-w-[230px] md:min-w-0 flex-1 rounded-3xl p-4 border clay-card-sm flex flex-col justify-between transition-all duration-200 ${colorClass}`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xl">{quest.badge}</span>
                  {quest.isDone && (
                    <span className="bg-[#4CC38A] text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 sticker-badge">
                      <Check className="w-2.5 h-2.5" /> Done
                    </span>
                  )}
                </div>
                <h4 className="font-bold text-xs sm:text-sm text-[#3B3556] leading-snug">
                  {quest.title}
                </h4>
                <p className="text-[11px] text-[#7A7592] mt-0.5 leading-tight">
                  {quest.subtitle}
                </p>
              </div>

              <div className="mt-3 pt-2">
                <button
                  type="button"
                  onClick={() => onTriggerQuest(quest)}
                  disabled={quest.isDone}
                  className={`w-full py-1.5 px-3 rounded-2xl text-xs font-bold transition-all text-center cursor-pointer ${
                    quest.isDone
                      ? 'bg-white/60 text-[#4CC38A] cursor-default'
                      : 'bg-white hover:bg-white/90 text-[#3B3556] shadow-xs active:scale-95'
                  }`}
                >
                  {quest.actionText}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
