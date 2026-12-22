/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  LAST_UPDATED,
  PLATFORM_OVERVIEW,
  HOW_IT_WORKS_STEPS,
  GLANCE_STICKERS,
  FEATURE_GROUPS,
  QUICK_ANSWERS,
  HowItWorksStep,
  GlanceSticker,
  FeatureGroup
} from '../content/platformFeatures';

interface PlatformFeaturesSectionProps {
  onStartPractice: () => void;
  onSignInPortal: () => void;
}

function renderStepIcon(iconKey: HowItWorksStep['iconKey']) {
  switch (iconKey) {
    case 'account':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" fill="#FFFFFF" />
        </svg>
      );
    case 'approval':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="#FFFFFF" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'write':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" rx="2" fill="#FFFFFF" />
          <path d="M6 10h2" />
          <path d="M10 10h2" />
          <path d="M14 10h4" />
          <path d="M6 14h12" />
        </svg>
      );
    case 'review':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="#FFFFFF" />
          <polyline points="14 2 14 8 20 8" />
          <path d="m9 15 2 2 4-4" />
        </svg>
      );
  }
}

function renderGlanceIcon(iconKey: GlanceSticker['iconKey']) {
  switch (iconKey) {
    case 'keyboard':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="6" width="20" height="12" rx="2" fill="#FFFFFF" />
          <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" />
        </svg>
      );
    case 'papers':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" fill="#FFFFFF" />
        </svg>
      );
    case 'precis':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="6" cy="6" r="3" fill="#FFFFFF" />
          <circle cx="6" cy="18" r="3" fill="#FFFFFF" />
          <path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12" />
        </svg>
      );
    case 'testseries':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" fill="#FFFFFF" />
          <path d="M8 2v4M16 2v4M3 10h18M9 16l2 2 4-4" />
        </svg>
      );
    case 'aieval':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z" fill="#FFFFFF" />
        </svg>
      );
    case 'pdf':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="#FFFFFF" />
          <path d="M8 13h8" />
          <path d="M8 17h6" stroke="#D92D20" />
        </svg>
      );
  }
}

function renderGroupIcon(iconKey: FeatureGroup['iconKey']) {
  switch (iconKey) {
    case 'terminal':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="2" fill="#FFFFFF" />
          <path d="M6 10l3 3-3 3" />
          <path d="M12 16h5" />
        </svg>
      );
    case 'questions':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" fill="#FFFFFF" />
          <path d="M10 8h6M10 12h4" />
        </svg>
      );
    case 'precis':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 19l7-7 3 3-7 7-3-3z" fill="#FFFFFF" />
          <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" fill="#FFFFFF" />
          <path d="M2 2l7.586 7.586" />
        </svg>
      );
    case 'tests':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" fill="#FFFFFF" />
        </svg>
      );
    case 'aieval':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z" fill="#FFFFFF" />
        </svg>
      );
    case 'exports':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="#FFFFFF" />
          <polyline points="14 2 14 8 20 8" />
          <path d="M8 14h8" />
          <path d="M8 18h5" stroke="#D92D20" />
        </svg>
      );
    case 'analytics':
      return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2" fill="#FFFFFF" />
          <path d="M8 16v-4M12 16V8M16 16v-6" />
        </svg>
      );
  }
}

export default function PlatformFeaturesSection({
  onStartPractice,
  onSignInPortal
}: PlatformFeaturesSectionProps) {
  // First feature group open by default; all others collapsed initially
  const [openGroupIds, setOpenGroupIds] = useState<Set<string>>(() => new Set([FEATURE_GROUPS[0].id]));
  const [openQaId, setOpenQaId] = useState<string | null>(QUICK_ANSWERS[0].id);

  const handleToggleGroup = (groupId: string) => {
    const isMobileViewport =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 767px)').matches;

    setOpenGroupIds((prev) => {
      const currentlyOpen = prev.has(groupId);
      if (isMobileViewport) {
        // Mobile accordion rule: at most one group open at a time
        return currentlyOpen ? new Set() : new Set([groupId]);
      }
      const next = new Set(prev);
      if (currentlyOpen) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  };

  const handleToggleQa = (qaId: string) => {
    setOpenQaId((prev) => (prev === qaId ? null : qaId));
  };

  return (
    <div id="platform-features" className="pf-root scroll-mt-24">
      <style>{`
        .pf-root {
          width: 100%;
          box-sizing: border-box;
        }
        .pf-section {
          max-width: 56rem;
          margin-left: auto;
          margin-right: auto;
          padding: 2.75rem 1rem;
          box-sizing: border-box;
        }
        @media (min-width: 640px) {
          .pf-section {
            padding: 3rem 1.5rem;
          }
        }
        @media (min-width: 1024px) {
          .pf-section {
            padding: 3rem 2rem;
          }
        }
        .pf-banner-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem 1.25rem;
          border-radius: 9999px;
          background-color: #FFD93D;
          border: 3px solid #111111;
          box-shadow: 4px 4px 0px #111111;
          color: #111111;
          font-weight: 900;
          font-size: 0.75rem;
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }
        @media (min-width: 640px) {
          .pf-banner-pill {
            font-size: 0.875rem;
          }
        }
        .pf-card {
          background-color: #FFFFFF;
          border: 3px solid #111111;
          box-shadow: 6px 6px 0px #111111;
          border-radius: 1rem;
          min-width: 0;
          overflow-wrap: break-word;
          box-sizing: border-box;
        }
        .pf-card-sm {
          background-color: #FFFFFF;
          border: 3px solid #111111;
          box-shadow: 4px 4px 0px #111111;
          border-radius: 1rem;
          min-width: 0;
          overflow-wrap: break-word;
          box-sizing: border-box;
        }
        .pf-sticker-tile {
          border: 3px solid #111111;
          box-shadow: 4px 4px 0px #111111;
          border-radius: 1rem;
          transition: transform 150ms ease;
          min-width: 0;
        }
        .pf-sticker-tile:hover {
          transform: translateY(-2px);
        }
        .pf-action-btn {
          border: 3px solid #111111;
          box-shadow: 4px 4px 0px #111111;
          border-radius: 9999px;
          min-height: 48px;
          font-weight: 900;
          color: #111111;
          transition: transform 150ms ease, box-shadow 150ms ease, background-color 150ms ease;
          cursor: pointer;
        }
        .pf-action-btn:hover {
          transform: translate(2px, 2px);
          box-shadow: 2px 2px 0px #111111;
        }
        .pf-action-btn:active {
          transform: translate(4px, 4px);
          box-shadow: none;
        }
        .pf-accordion-trigger {
          width: 100%;
          min-height: 52px;
          text-align: left;
          cursor: pointer;
          background: transparent;
          border: none;
        }
        .pf-focus-ring:focus-visible {
          outline: 3px solid #4C9AFF;
          outline-offset: 2px;
        }
        .pf-chevron {
          transition: transform 180ms ease;
        }
        .pf-chevron-open {
          transform: rotate(180deg);
        }
        @media (prefers-reduced-motion: reduce) {
          .pf-sticker-tile,
          .pf-action-btn,
          .pf-chevron {
            transition: none !important;
            transform: none !important;
          }
        }
      `}</style>

      {/* ================================================================
          SECTION A: WHAT'S THIS PLATFORM?
         ================================================================ */}
      <section className="pf-section" aria-labelledby="pf-overview-heading">
        <div className="text-center mb-8">
          <div className="pf-banner-pill">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" fill="#FFFFFF" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" fill="#FFFFFF" />
            </svg>
            <span>{PLATFORM_OVERVIEW.eyebrow}</span>
          </div>
          <h2 id="pf-overview-heading" className="text-2xl sm:text-3xl font-black text-[#111111] mt-3 leading-tight">
            {PLATFORM_OVERVIEW.heading}
          </h2>
        </div>

        <div className="pf-card p-5 sm:p-7 space-y-6">
          <div className="space-y-3">
            {PLATFORM_OVERVIEW.paragraphs.map((para, idx) => (
              <p key={idx} className="text-sm sm:text-base font-semibold text-slate-800 leading-relaxed">
                {para}
              </p>
            ))}
          </div>

          <div className="pt-4 border-t-[2px] border-[#111111]/15">
            <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-[#111111] mb-3.5">
              Who It Is Built For
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {PLATFORM_OVERVIEW.audiences.map((aud) => (
                <div
                  key={aud.id}
                  className="bg-[#FFFBF0] border-[3px] border-[#111111] shadow-[3px_3px_0px_#111111] rounded-xl p-4 flex flex-col gap-1.5 min-w-0"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3.5 h-3.5 rounded-full border-[2px] border-[#111111] shrink-0"
                      style={{ backgroundColor: aud.accentHex }}
                      aria-hidden="true"
                    />
                    <h4 className="text-sm font-black text-[#111111] leading-snug">
                      {aud.title}
                    </h4>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-relaxed">
                    {aud.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          SECTION B: HOW IT WORKS (4 STICKER STEPS)
         ================================================================ */}
      <section className="pf-section" aria-labelledby="pf-how-it-works-heading">
        <div className="text-center mb-8">
          <div className="pf-banner-pill">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="#FFFFFF" />
              <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" fill="#FFD93D" />
            </svg>
            <span>How It Works</span>
          </div>
          <h2 id="pf-how-it-works-heading" className="text-2xl sm:text-3xl font-black text-[#111111] mt-3 leading-tight">
            From Creating Your Account to Exam-Ready Practice
          </h2>
          <p className="text-sm font-semibold text-slate-700 mt-1.5 max-w-xl mx-auto">
            Every candidate gets an individual approved account so drafts, transcripts, streaks, and test records stay synced under your profile.
          </p>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 list-none p-0 m-0">
          {HOW_IT_WORKS_STEPS.map((step) => (
            <li key={step.stepNumber} className="pf-card-sm p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full bg-[#FFD93D] border-[2px] border-[#111111] shadow-[2px_2px_0px_#111111] text-xs font-black text-[#111111]">
                  Step {step.stepNumber}
                </span>
                <div
                  className="w-11 h-11 rounded-xl border-[3px] border-[#111111] shadow-[3px_3px_0px_#111111] flex items-center justify-center shrink-0"
                  style={{ backgroundColor: step.accentHex }}
                >
                  {renderStepIcon(step.iconKey)}
                </div>
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-[#111111] leading-snug">
                  {step.title}
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ================================================================
          SECTION C: EVERYTHING INSIDE (6 STICKERS + EXPANDABLE GROUPS)
         ================================================================ */}
      <section className="pf-section" aria-labelledby="pf-everything-heading">
        <div className="text-center mb-8">
          <div className="pf-banner-pill">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="3" fill="#FFFFFF" />
              <path d="m8 12 3 3 5-6" />
            </svg>
            <span>Everything Inside</span>
          </div>
          <h2 id="pf-everything-heading" className="text-2xl sm:text-3xl font-black text-[#111111] mt-3 leading-tight">
            Every Tool Built Into Descripto Pro
          </h2>
          <p className="text-sm font-semibold text-slate-700 mt-1.5 max-w-xl mx-auto">
            Browse what comes inside the candidate workspace—from strict CBT writing to Précis, Test Series, PDF spell marks, and analytics.
          </p>
        </div>

        {/* 6 Quick At-a-Glance Stickers */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
          {GLANCE_STICKERS.map((sticker, idx) => (
            <div
              key={sticker.id}
              className="pf-sticker-tile p-3 flex flex-col items-center text-center gap-1.5"
              style={{
                backgroundColor: sticker.accentHex,
                transform: idx % 2 === 0 ? 'rotate(-1deg)' : 'rotate(1deg)'
              }}
            >
              <div className="w-9 h-9 rounded-lg bg-[#FFFFFF] border-[2px] border-[#111111] shadow-[2px_2px_0px_#111111] flex items-center justify-center shrink-0">
                {renderGlanceIcon(sticker.iconKey)}
              </div>
              <div className="text-xs sm:text-sm font-black text-[#111111] leading-tight">
                {sticker.label}
              </div>
              <div className="text-[11px] font-bold text-slate-900 leading-tight">
                {sticker.sublabel}
              </div>
            </div>
          ))}
        </div>

        {/* 7 Feature Groups (First open by default; 1 open at a time on mobile, 2-column grid on desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {FEATURE_GROUPS.map((group, index) => {
            const isOpen = openGroupIds.has(group.id);
            const triggerId = `pf-group-btn-${group.id}`;
            const panelId = `pf-group-panel-${group.id}`;
            const isFeaturedWide = index === 0;

            return (
              <div
                key={group.id}
                className={`pf-card overflow-hidden ${isFeaturedWide ? 'md:col-span-2' : ''}`}
              >
                <h3 className="m-0">
                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => handleToggleGroup(group.id)}
                    className={`pf-accordion-trigger pf-focus-ring p-4 sm:p-5 flex items-start sm:items-center justify-between gap-3 transition-colors ${
                      isOpen ? 'bg-[#FFF3B0]/55' : 'bg-[#FFFFFF] hover:bg-[#FFFBF0]'
                    }`}
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                      <div
                        className="w-11 h-11 rounded-xl border-[3px] border-[#111111] shadow-[3px_3px_0px_#111111] flex items-center justify-center shrink-0"
                        style={{ backgroundColor: group.accentHex }}
                      >
                        {renderGroupIcon(group.iconKey)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-0.5">
                          <span className="text-base sm:text-lg font-black text-[#111111] leading-snug">
                            {group.title}
                          </span>
                          <span className="bg-[#FFFBF0] border-[2px] border-[#111111] text-[#111111] text-[10px] font-black px-2 py-0.5 rounded-full uppercase">
                            {group.badgeText}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-snug">
                          {group.summary}
                        </p>
                      </div>
                    </div>

                    <span
                      className="w-9 h-9 rounded-full border-[2px] border-[#111111] bg-[#FFFFFF] shadow-[2px_2px_0px_#111111] flex items-center justify-center shrink-0 mt-1 sm:mt-0"
                      aria-hidden="true"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#111111"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={`pf-chevron ${isOpen ? 'pf-chevron-open' : ''}`}
                      >
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </span>
                  </button>
                </h3>

                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className="border-t-[2px] border-[#111111] bg-[#FFFFFF] p-4 sm:p-5 space-y-3"
                  >
                    <ul
                      className={`list-none p-0 m-0 gap-3 ${
                        isFeaturedWide ? 'grid grid-cols-1 md:grid-cols-2 gap-3.5' : 'space-y-3'
                      }`}
                    >
                      {group.items.map((item, itemIdx) => (
                        <li
                          key={itemIdx}
                          className="bg-[#FFFBF0] border-[2px] border-[#111111] rounded-xl p-3 flex items-start gap-2.5 min-w-0"
                        >
                          <span
                            className="w-5 h-5 rounded-md border-[2px] border-[#111111] flex items-center justify-center shrink-0 mt-0.5"
                            style={{ backgroundColor: group.accentHex }}
                            aria-hidden="true"
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          </span>
                          <div className="min-w-0 text-xs sm:text-sm leading-relaxed text-slate-800">
                            <span className="font-black text-[#111111]">{item.label}: </span>
                            <span className="font-semibold text-slate-700">{item.detail}</span>
                          </div>
                        </li>
                      ))}
                    </ul>

                    {group.footnote && (
                      <div className="bg-[#FFF3B0] border-[2px] border-[#111111] rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#111111] leading-relaxed">
                        {group.footnote}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ================================================================
          SECTION D: QUICK ANSWERS (VISITOR & ACCOUNT GUIDE)
         ================================================================ */}
      <section className="pf-section" aria-labelledby="pf-quick-answers-heading">
        <div className="text-center mb-8">
          <div className="pf-banner-pill">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="#FFFFFF" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span>Quick Answers</span>
          </div>
          <h2 id="pf-quick-answers-heading" className="text-2xl sm:text-3xl font-black text-[#111111] mt-3 leading-tight">
            Before You Create Your Account
          </h2>
        </div>

        <div className="space-y-3.5">
          {QUICK_ANSWERS.map((qa) => {
            const isOpen = openQaId === qa.id;
            const triggerId = `pf-qa-btn-${qa.id}`;
            const panelId = `pf-qa-panel-${qa.id}`;

            return (
              <div
                key={qa.id}
                className={`border-[3px] border-[#111111] shadow-[6px_6px_0px_#111111] rounded-2xl overflow-hidden transition-colors ${
                  isOpen ? 'bg-[#FFF3B0]' : 'bg-[#FFFFFF] hover:bg-[#FFFBF0]'
                }`}
              >
                <h3 className="m-0">
                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => handleToggleQa(qa.id)}
                    className="pf-accordion-trigger pf-focus-ring p-4 sm:p-5 flex items-center justify-between gap-3"
                  >
                    <span className="text-sm sm:text-base font-black text-[#111111] leading-snug">
                      {qa.question}
                    </span>
                    <span
                      className="w-8 h-8 rounded-full border-[2px] border-[#111111] bg-[#FFFFFF] shadow-[2px_2px_0px_#111111] flex items-center justify-center shrink-0"
                      aria-hidden="true"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#111111"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={`pf-chevron ${isOpen ? 'pf-chevron-open' : ''}`}
                      >
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </span>
                  </button>
                </h3>

                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className="px-4 pb-5 sm:px-5 sm:pb-5 text-xs sm:text-sm font-semibold text-slate-800 leading-relaxed border-t-[2px] border-[#111111] pt-3"
                  >
                    {qa.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ================================================================
          UPDATED STAMP + CLOSING CTA STRIP
         ================================================================ */}
      <section className="pf-section pt-2" aria-labelledby="pf-closing-heading">
        <div className="text-center mb-6">
          <span className="inline-block bg-[#FFFFFF] border-[2px] border-[#111111] shadow-[2px_2px_0px_#111111] rounded-full px-3.5 py-1 text-xs font-bold text-[#111111]">
            Feature list updated: {LAST_UPDATED}
          </span>
        </div>

        <div className="relative pr-2 pb-2">
          <div className="absolute inset-0 bg-[#C9B8FF] rounded-2xl border-[3px] border-[#111111] translate-x-2 translate-y-2 -z-10" aria-hidden="true" />
          <div className="bg-[#FFD93D] border-[3px] border-[#111111] shadow-[6px_6px_0px_#111111] rounded-2xl p-6 sm:p-8 text-center space-y-4">
            <h2 id="pf-closing-heading" className="text-2xl sm:text-3xl font-black text-[#111111] leading-tight">
              Ready to Build Exam-Day Discipline?
            </h2>
            <p className="text-sm sm:text-base font-bold text-slate-900 max-w-xl mx-auto leading-relaxed">
              Create your candidate account for admin approval or sign in to enter the Practice Terminal and Test Series.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2 max-w-lg mx-auto">
              <button
                type="button"
                onClick={onStartPractice}
                className="pf-action-btn pf-focus-ring w-full sm:w-auto bg-[#FFFFFF] hover:bg-[#FFFBF0] px-6 py-3 text-sm sm:text-base flex items-center justify-center gap-2"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#FFD93D" stroke="#111111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
                <span>Start Practice Simulator</span>
              </button>

              <button
                type="button"
                onClick={onSignInPortal}
                className="pf-action-btn pf-focus-ring w-full sm:w-auto bg-[#C9B8FF] hover:bg-[#b8a3ff] px-6 py-3 text-sm sm:text-base flex items-center justify-center gap-2"
              >
                <span>Sign In / Enter Portal</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
