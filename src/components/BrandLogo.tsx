/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark' | 'compact' | 'gold';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showSubtitle?: boolean;
  showTitle?: boolean;
  iconOnly?: boolean;
  className?: string;
}

export default function BrandLogo({ 
  variant = 'dark', 
  size = 'md', 
  showSubtitle = true,
  showTitle = true,
  iconOnly = false,
  className = '' 
}: BrandLogoProps) {

  // Dimensions
  const sizeMap = {
    sm: { logo: 'w-7 h-7', title: 'text-sm', subtitle: 'text-[9px]' },
    md: { logo: 'w-9 h-9', title: 'text-base sm:text-lg', subtitle: 'text-[10px]' },
    lg: { logo: 'w-11 h-11', title: 'text-xl sm:text-2xl', subtitle: 'text-xs' },
    xl: { logo: 'w-14 h-14', title: 'text-2xl sm:text-3xl', subtitle: 'text-sm' }
  };

  const currentSize = sizeMap[size];

  // Color theme classes
  const isDarkBg = variant === 'dark'; // shown on dark header/backgrounds
  const isGoldVariant = variant === 'gold';

  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      
      {/* Refined Banking & Academic Seal */}
      <div className={`relative ${currentSize.logo} shrink-0 rounded-lg p-0.5 shadow-sm transition-transform duration-200 hover:scale-105 bg-slate-700/60 border border-slate-600/50`}>
        <div className="w-full h-full bg-[#0f172a] rounded-[6px] flex items-center justify-center relative overflow-hidden p-1.5 border border-slate-700/60">
          
          {/* Subtle Background Glow inside emblem */}
          <div className="absolute inset-0 bg-gradient-to-tr from-slate-900 via-slate-800 to-blue-950/40 opacity-90"></div>
          
          {/* Detailed SVG Emblem: Steel Blue & Silver Precision Quill on Banking Shield */}
          <svg 
            viewBox="0 0 100 100" 
            className="w-full h-full relative z-10 filter drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              {/* Platinum Silver Gradient */}
              <linearGradient id="silverGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f8fafc" />
                <stop offset="50%" stopColor="#cbd5e1" />
                <stop offset="100%" stopColor="#94a3b8" />
              </linearGradient>

              {/* Steel Blue Gradient */}
              <linearGradient id="steelGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#60a5fa" />
                <stop offset="50%" stopColor="#3b82f6" />
                <stop offset="100%" stopColor="#1d4ed8" />
              </linearGradient>

              {/* Shield Fill Gradient */}
              <linearGradient id="shieldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
            </defs>

            {/* Shield Outline */}
            <path 
              d="M50 5 L85 18 C85 55 70 82 50 95 C30 82 15 55 15 18 Z" 
              fill="url(#shieldGrad)" 
              stroke="url(#silverGradient)" 
              strokeWidth="3.5" 
              strokeLinejoin="round"
            />

            {/* Inner Shield Accent Ring */}
            <path 
              d="M50 12 L78 23 C78 52 65 74 50 85 C35 74 22 52 22 23 Z" 
              fill="none" 
              stroke="#334155" 
              strokeWidth="1.5" 
              strokeDasharray="3 2"
              opacity="0.9"
            />

            {/* Fountain Pen / Quill Nib Symbolizing Descriptive Precision */}
            <path 
              d="M50 20 L62 48 L50 82 L38 48 Z" 
              fill="url(#steelGradient)"
            />

            {/* Nib Slit & Ink Point */}
            <path 
              d="M50 20 L50 58" 
              stroke="#f8fafc" 
              strokeWidth="2" 
              strokeLinecap="round"
            />

            <circle cx="50" cy="58" r="2.5" fill="#f8fafc" />

            {/* Clean Balance Marks */}
            <path d="M28 35 L34 35" stroke="url(#silverGradient)" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M66 35 L72 35" stroke="url(#silverGradient)" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M30 45 L35 45" stroke="url(#silverGradient)" strokeWidth="1" strokeLinecap="round" />
            <path d="M65 45 L70 45" stroke="url(#silverGradient)" strokeWidth="1" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {/* Brand Typography */}
      {!iconOnly && showTitle && (
        <div className="flex flex-col leading-tight">
          <div className={`font-display font-bold tracking-tight flex items-center gap-1.5 ${currentSize.title}`}>
            <span className={isDarkBg || isGoldVariant ? 'text-white' : 'text-[#111111]'}>
              DESCRIPTO
            </span>
            <span className="text-[#3b82f6] font-extrabold uppercase tracking-wide">
              PRO
            </span>
            {isGoldVariant && (
              <span className="bg-slate-800 text-slate-300 border border-slate-700 text-[9px] px-1.5 py-0.2 rounded font-mono font-medium tracking-widest uppercase ml-0.5">
                CBT
              </span>
            )}
          </div>

          {showSubtitle && (
            <span className={`font-mono text-[10px] font-medium tracking-wider uppercase ${
              isDarkBg ? 'text-slate-400' : 'text-slate-700'
            }`}>
              Banking & Regulatory Exam Simulator
            </span>
          )}
        </div>
      )}

    </div>
  );
}
