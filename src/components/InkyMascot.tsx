/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export type InkyMood = 'sleepy' | 'happy' | 'cheering' | 'reading' | 'pencil';

interface InkyMascotProps {
  mood?: InkyMood;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  bubbleText?: string;
  className?: string;
}

export default function InkyMascot({
  mood = 'happy',
  size = 'md',
  bubbleText,
  className = ''
}: InkyMascotProps) {
  const pixelSizes = {
    sm: 48,
    md: 64,
    lg: 80,
    xl: 96
  };

  const dim = pixelSizes[size];

  return (
    <div className={`relative inline-flex flex-col items-center select-none ${className}`}>
      {/* Speech bubble if provided */}
      {bubbleText && (
        <div className="relative mb-2 max-w-[180px] sm:max-w-[200px] text-center bg-white text-[#3B3556] px-3 py-1.5 rounded-2xl clay-card-sm border border-[#E6E0FF] text-xs sm:text-sm font-semibold leading-snug animate-in fade-in duration-200"
          style={{ fontFamily: 'var(--font-caveat), Caveat, cursive, sans-serif', fontSize: '15px' }}
        >
          {bubbleText}
          {/* Bubble tail */}
          <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-r border-b border-[#E6E0FF] rotate-45" />
        </div>
      )}

      {/* Inky Character Inline SVG */}
      <div className="animate-inky-idle transition-transform duration-200">
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-md"
          aria-label={`Inky the ink-drop mascot, feeling ${mood}`}
        >
          {/* Soft outer glow */}
          <circle cx="50" cy="55" r="38" fill="#6F7BF7" fillOpacity="0.12" />

          {/* Main Ink Drop Body - pear/drop shape with gentle curves */}
          <path
            d="M50 12 C50 12, 22 42, 22 62 C22 78, 34 88, 50 88 C66 88, 78 78, 78 62 C78 42, 50 12, 50 12 Z"
            fill="url(#inkyGrad)"
            stroke="#3B3556"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Highlights on top left */}
          <path
            d="M34 46 C30 52, 29 60, 31 66"
            stroke="#FFFFFF"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeOpacity="0.85"
          />
          <circle cx="38" cy="38" r="2.5" fill="#FFFFFF" fillOpacity="0.85" />

          {/* Golden Pen Nib Tip on top */}
          <path
            d="M50 8 L44 20 L56 20 Z"
            fill="#FFD269"
            stroke="#3B3556"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="50" y1="12" x2="50" y2="18" stroke="#3B3556" strokeWidth="1.5" />
          <circle cx="50" cy="18" r="1.5" fill="#3B3556" />

          {/* Cheeks - soft coral blush */}
          <ellipse cx="33" cy="67" rx="5" ry="3.5" fill="#FF8E72" fillOpacity="0.55" />
          <ellipse cx="67" cy="67" rx="5" ry="3.5" fill="#FF8E72" fillOpacity="0.55" />

          {/* Expressions by Mood */}
          {mood === 'sleepy' && (
            <>
              {/* Closed curved sleepy eyes */}
              <path d="M35 60 Q40 65 45 60" stroke="#3B3556" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              <path d="M55 60 Q60 65 65 60" stroke="#3B3556" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              {/* Tiny peaceful mouth */}
              <circle cx="50" cy="69" r="2" fill="#3B3556" />
              {/* Cute Zzz */}
              <text x="75" y="32" fill="#6F7BF7" fontSize="12" fontWeight="bold" fontFamily="sans-serif">z</text>
              <text x="82" y="24" fill="#6F7BF7" fontSize="14" fontWeight="bold" fontFamily="sans-serif">Z</text>
            </>
          )}

          {mood === 'happy' && (
            <>
              {/* Big happy sparkly eyes */}
              <circle cx="40" cy="58" r="4" fill="#3B3556" />
              <circle cx="60" cy="58" r="4" fill="#3B3556" />
              <circle cx="41.5" cy="56.5" r="1.5" fill="#FFFFFF" />
              <circle cx="61.5" cy="56.5" r="1.5" fill="#FFFFFF" />
              {/* Open cute smile */}
              <path d="M43 67 Q50 74 57 67" stroke="#3B3556" strokeWidth="2.5" strokeLinecap="round" fill="#FF8E72" fillOpacity="0.5" />
              {/* Tiny hand wave */}
              <path d="M74 65 Q85 58 82 50" stroke="#3B3556" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            </>
          )}

          {mood === 'cheering' && (
            <>
              {/* Ecstatic joyful eyes */}
              <path d="M34 59 Q40 52 46 59" stroke="#3B3556" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              <path d="M54 59 Q60 52 66 59" stroke="#3B3556" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              {/* Big open smile */}
              <path d="M42 66 Q50 78 58 66 Z" fill="#FF8E72" stroke="#3B3556" strokeWidth="2" strokeLinejoin="round" />
              {/* Both arms raised cheering */}
              <path d="M25 65 Q15 52 20 44" stroke="#3B3556" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              <path d="M75 65 Q85 52 80 44" stroke="#3B3556" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              {/* Sparkles around */}
              <path d="M14 36 L17 40 L14 44 L11 40 Z" fill="#FFD269" />
              <path d="M85 34 L88 38 L85 42 L82 38 Z" fill="#FFD269" />
              <path d="M72 16 L74 19 L72 22 L70 19 Z" fill="#FF8E72" />
            </>
          )}

          {mood === 'reading' && (
            <>
              {/* Cute focused downward eyes */}
              <circle cx="41" cy="59" r="3.5" fill="#3B3556" />
              <circle cx="59" cy="59" r="3.5" fill="#3B3556" />
              <circle cx="42" cy="60" r="1.2" fill="#FFFFFF" />
              <circle cx="60" cy="60" r="1.2" fill="#FFFFFF" />
              {/* Tiny round spectacles */}
              <circle cx="41" cy="59" r="7" stroke="#3B3556" strokeWidth="1.5" fill="none" />
              <circle cx="59" cy="59" r="7" stroke="#3B3556" strokeWidth="1.5" fill="none" />
              <line x1="48" y1="59" x2="52" y2="59" stroke="#3B3556" strokeWidth="1.5" />
              {/* Little smile */}
              <path d="M46 70 Q50 73 54 70" stroke="#3B3556" strokeWidth="2" strokeLinecap="round" fill="none" />
              {/* Tiny open book held in hands */}
              <path d="M36 78 L50 75 L64 78 L64 86 L50 83 L36 86 Z" fill="#FFF1B8" stroke="#3B3556" strokeWidth="1.5" />
              <line x1="50" y1="75" x2="50" y2="83" stroke="#3B3556" strokeWidth="1.5" />
            </>
          )}

          {mood === 'pencil' && (
            <>
              {/* Determined bright eyes */}
              <circle cx="40" cy="58" r="4" fill="#3B3556" />
              <circle cx="60" cy="58" r="4" fill="#3B3556" />
              <circle cx="42" cy="57" r="1.5" fill="#FFFFFF" />
              <circle cx="62" cy="57" r="1.5" fill="#FFFFFF" />
              {/* Smile */}
              <path d="M44 67 Q50 72 56 67" stroke="#3B3556" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              {/* Holding a cute pencil */}
              <g transform="translate(68, 48) rotate(35)">
                <rect x="0" y="0" width="8" height="24" rx="2" fill="#FFE3D3" stroke="#3B3556" strokeWidth="1.5" />
                <path d="M0 0 L4 -6 L8 0 Z" fill="#FF8E72" stroke="#3B3556" strokeWidth="1.5" />
                <polygon points="3,-4 4,-6 5,-4" fill="#3B3556" />
                <rect x="0" y="20" width="8" height="4" fill="#FFDCE5" />
              </g>
            </>
          )}

          {/* Gradients */}
          <defs>
            <linearGradient id="inkyGrad" x1="22" y1="12" x2="78" y2="88" gradientUnits="userSpaceOnUse">
              <stop stopColor="#9CA8FF" />
              <stop offset="0.5" stopColor="#7E8BF9" />
              <stop offset="1" stopColor="#6F7BF7" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    </div>
  );
}
