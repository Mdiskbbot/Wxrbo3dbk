/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  BookOpen, 
  Clock, 
  FileText, 
  TrendingUp, 
  ArrowRight, 
  ChevronDown, 
  ShieldCheck, 
  Landmark, 
  Keyboard, 
  Headphones,
  Zap, 
  HelpCircle, 
  Award,
  Layers,
  FileCheck,
  Star,
  Sparkles,
  AlertTriangle,
  Lightbulb,
  CheckCircle2
} from 'lucide-react';
import { Announcement, RoadmapItem, SystemUpdate } from '../types';
import BrandLogo from './BrandLogo';
import LegalPoliciesModal from './LegalPoliciesModal';
import PlatformFeaturesSection from './PlatformFeaturesSection';

const PORTAL_BTN_LABEL = 'Enter Portal';

interface HomeViewProps {
  onNavigate: (view: string) => void;
  announcements: Announcement[];
  roadmap: RoadmapItem[];
  updates: SystemUpdate[];
  isLoggedIn: boolean;
  accessMode?: 'open' | 'login';
}

export default function HomeView({ onNavigate, announcements, roadmap, updates, isLoggedIn, accessMode = 'open' }: HomeViewProps) {
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const [activeInfoTab, setActiveInfoTab] = useState<'announcements' | 'roadmap' | 'updates'>('announcements');
  
  // Legal modal states
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<'disclaimer' | 'terms' | 'privacy' | 'contact'>('disclaimer');

  const openLegalModal = (tab: 'disclaimer' | 'terms' | 'privacy' | 'contact') => {
    setLegalTab(tab);
    setIsLegalModalOpen(true);
  };

  const toggleFaq = (index: number) => {
    setExpandedFaq(prev => (prev === index ? null : index));
  };

  const faqs = [
    {
      q: "Does this simulator accurately replicate the actual RBI Grade B Phase 2 CBT interface?",
      a: "Yes. The simulator replicates the official computer-based testing (CBT) interface used in RBI Grade B Phase II examinations, including question status indicators, strict word counters (400 words for 10 Marks, 600 words for 15 Marks), countdown timers, and strict keyboard input restrictions."
    },
    {
      q: "How does the Real Exam Hall Ambience sound work?",
      a: "When you start practicing in the answer writing window, you can enable the background 'Exam Sound' toggle. It streams genuine exam center typing sounds in the background to build mental endurance against noise distractions in the real exam hall without showing any distracting video."
    },
    {
      q: "What happens if my browser crashes, battery dies, or I accidentally switch tabs?",
      a: "Your text is continuously protected with dual-engine autosave: it records your draft locally and to the secure database every 5 seconds, plus instantly saves whenever the window loses focus. Simply re-open the simulator to recover your draft seamlessly."
    },
    {
      q: "How does the AI Diagnostic Evaluation grade my answers?",
      a: "The AI evaluator scores your descriptive answers against official RBI benchmarks: Conceptual Accuracy & Syllabus Relevance (40%), Answer Structure & Logical Flow (25%), Content Depth with Facts/Schemes (25%), and Grammar/Language Precision (10%)."
    }
  ];

  const papers = [
    {
      id: 'esi',
      code: 'Paper 1',
      title: 'Economic & Social Issues',
      sub: 'Growth, Sustainable Dev, Monetary Policy & Social Structure',
      marks: '10 & 15 Marks',
      tag: 'ESI',
      tileColor: 'bg-[#4DB6A0]'
    },
    {
      id: 'english',
      code: 'Paper 2',
      title: 'English (Writing Skills)',
      sub: 'Descriptive Essay, Precis Writing & Reading Comprehension',
      marks: '15 & 20 Marks',
      tag: 'Essay',
      tileColor: 'bg-[#C9B8FF]'
    },
    {
      id: 'fm',
      code: 'Paper 3',
      title: 'Finance & Management',
      sub: 'Financial Systems, RBI Regulations, Leadership & Governance',
      marks: '10 & 15 Marks',
      tag: 'FM',
      tileColor: 'bg-[#FFD93D]'
    }
  ];

  return (
    <div 
      id="home-view" 
      className="min-h-screen bg-[#FFFBF0] text-[#111111] flex flex-col font-display selection:bg-[#FFD93D] selection:text-[#111111] relative overflow-x-hidden"
      style={{
        backgroundImage: 'radial-gradient(#d3cebe 1.5px, transparent 1.5px)',
        backgroundSize: '24px 24px'
      }}
    >
      
      {/* 1. SLIM TOP ANNOUNCEMENT STRIP */}
      <div className="bg-[#FFD93D] border-b-[3px] border-[#111111] text-[#111111] font-extrabold text-[11px] sm:text-xs py-2 px-4 text-center tracking-wider uppercase flex items-center justify-center gap-2">
        <Star className="w-3.5 h-3.5 fill-[#111111] text-[#111111] shrink-0 animate-doodle-float" />
        <span>RBI Grade B Phase II CBT Descriptive Practice • Real Terminal Constraints Active</span>
        <Star className="w-3.5 h-3.5 fill-[#111111] text-[#111111] shrink-0 animate-doodle-float-alt hidden sm:inline-block" />
      </div>

      {/* 2. HEADER NAVIGATION */}
      <header className="sticky top-0 z-40 bg-[#FFFBF0] border-b-[3px] border-[#111111]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3">
          
          {/* Logo Tile + Title */}
          <div 
            className="flex items-center gap-3 cursor-pointer group" 
            onClick={() => onNavigate('home')}
          >
            <div className="w-11 h-11 bg-[#FFD93D] border-[3px] border-[#111111] shadow-[3px_3px_0px_#111111] rounded-xl flex items-center justify-center p-1 group-hover:translate-x-[1px] group-hover:translate-y-[1px] group-hover:shadow-[2px_2px_0px_#111111] transition-all">
              <BrandLogo iconOnly size="md" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-black tracking-tight text-[#111111]">
                  RBI Grade B
                </span>
                <span className="bg-[#C9B8FF] text-[#111111] border-[2px] border-[#111111] shadow-[2px_2px_0px_#111111] text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase">
                  Phase II
                </span>
              </div>
              <p className="text-[11px] font-semibold text-slate-700 hidden sm:block">
                Descriptive Examination Practice Portal
              </p>
            </div>
          </div>

          {/* Right Header Status & Action */}
          <div className="flex items-center gap-3">
            {/* Quiet Operational Status Pill */}
            <div className="hidden md:flex items-center gap-2 bg-[#FFFFFF] border-[2px] border-[#111111] shadow-[2px_2px_0px_#111111] rounded-full px-3 py-1 text-[#111111] text-xs font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-[#4DB6A0] border border-[#111111] animate-pulse" />
              <span>CBT Engine Ready</span>
            </div>

            {/* Primary Action Button */}
            {isLoggedIn ? (
              <button
                onClick={() => onNavigate('dashboard')}
                id="header-candidate-portal-btn"
                className="bg-[#4C9AFF] hover:bg-[#3b82f6] text-[#111111] font-black px-4 sm:px-5 py-2.5 rounded-full border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] text-xs sm:text-sm transition-all duration-150 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#111111] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none flex items-center gap-2 cursor-pointer min-h-[48px]"
              >
                <Landmark className="w-4 h-4 text-[#111111]" />
                <span>Candidate Portal</span>
                <ArrowRight className="w-4 h-4 text-[#111111]" />
              </button>
            ) : (
              <button
                onClick={() => onNavigate('login')}
                id="header-sign-in-btn"
                className="bg-[#C9B8FF] hover:bg-[#b8a3ff] text-[#111111] font-black px-4 sm:px-5 py-2.5 rounded-full border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] text-xs sm:text-sm transition-all duration-150 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#111111] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none flex items-center gap-2 cursor-pointer min-h-[48px]"
              >
                <span>{accessMode === 'login' ? 'Sign In / Enter Portal' : PORTAL_BTN_LABEL}</span>
                <ArrowRight className="w-4 h-4 text-[#111111]" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 3. HERO SECTION */}
      <main className="flex-1">
        <section className="relative pt-8 pb-12 sm:pt-14 sm:pb-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto text-center">
          
          {/* Top Yellow Badge Banner */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFD93D] border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] text-[#111111] text-xs sm:text-sm font-black uppercase tracking-wider mb-6">
            <Star className="w-4 h-4 fill-[#111111] text-[#111111]" />
            <span>RBI Grade B Phase II Descriptive Practice</span>
          </div>

          {/* Playful Headline with Sticker & Hand-drawn Doodle */}
          <div className="relative max-w-3xl mx-auto mb-6">
            
            {/* Hand-drawn floating star doodle left */}
            <div className="absolute -top-6 -left-3 sm:-left-8 pointer-events-none select-none text-[#FFD93D] animate-doodle-float hidden sm:block" aria-hidden="true">
              <svg width="42" height="42" viewBox="0 0 40 40" fill="none">
                <path d="M20 2L24.5 14.5L38 16L27 24.5L30.5 38L20 30L9.5 38L13 24.5L2 16L15.5 14.5L20 2Z" fill="#FFD93D" stroke="#111111" strokeWidth="3" strokeLinejoin="round" />
              </svg>
            </div>

            {/* Hand-drawn floating star doodle right */}
            <div className="absolute -top-3 -right-3 sm:-right-8 pointer-events-none select-none text-[#C9B8FF] animate-doodle-float-alt hidden sm:block" aria-hidden="true">
              <svg width="36" height="36" viewBox="0 0 40 40" fill="none">
                <path d="M20 2L24.5 14.5L38 16L27 24.5L30.5 38L20 30L9.5 38L13 24.5L2 16L15.5 14.5L20 2Z" fill="#C9B8FF" stroke="#111111" strokeWidth="3" strokeLinejoin="round" />
              </svg>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-[#111111] tracking-tight leading-[1.3] sm:leading-[1.25] pb-3">
              Practice descriptive writing like it's{' '}
              <span className="relative inline-block mt-2 sm:mt-0">
                <span className="bg-[#C9B8FF] border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] -rotate-2 inline-block px-3.5 py-1 rounded-xl text-[#111111] whitespace-nowrap">
                  the real exam.
                </span>
                {/* Hand-drawn Squiggly Underline SVG */}
                <svg className="absolute -bottom-2 left-0 w-full h-3 pointer-events-none" viewBox="0 0 200 12" fill="none" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 7C35 2 65 11 100 6C135 1 165 10 198 5" stroke="#111111" strokeWidth="3.5" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
          </div>

          {/* Subtext */}
          <p className="text-base sm:text-lg text-slate-800 font-semibold max-w-2xl mx-auto leading-relaxed mb-8">
            Designed specifically for RBI Grade B Phase II candidates. Practice ESI, FM, and English papers with live word counters, strict keyboard rules, and instant diagnostic feedback.
          </p>

          {/* Primary CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto mb-10">
            <button
              onClick={() => onNavigate(isLoggedIn ? 'dashboard' : 'login')}
              id="hero-start-practice-btn"
              className="w-full sm:w-auto bg-[#FFD93D] hover:bg-[#ffcd1a] text-[#111111] border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] font-black text-sm sm:text-base px-7 py-3.5 rounded-full hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#111111] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer min-h-[48px]"
            >
              <Zap className="w-5 h-5 fill-[#111111] text-[#111111]" />
              <span>Start Practice Simulator</span>
              <ArrowRight className="w-5 h-5 text-[#111111]" />
            </button>

            <button
              onClick={() => onNavigate(isLoggedIn ? 'dashboard' : 'login')}
              id="hero-view-questions-btn"
              className="w-full sm:w-auto bg-[#FFFFFF] hover:bg-[#FFFBF0] text-[#111111] border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] font-black text-sm sm:text-base px-6 py-3.5 rounded-full hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#111111] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer min-h-[48px]"
            >
              <BookOpen className="w-5 h-5 text-[#111111]" />
              <span>Explore Question Bank</span>
            </button>
          </div>

          <div className="mb-8 -mt-6 flex justify-center">
            <a
              href="#platform-features"
              onClick={(e) => {
                const target = document.getElementById('platform-features');
                if (target) {
                  e.preventDefault();
                  const reduce =
                    typeof window !== 'undefined' &&
                    typeof window.matchMedia === 'function' &&
                    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                  target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
                }
              }}
              className="inline-flex items-center justify-center min-h-[44px] px-3 text-xs sm:text-sm font-extrabold text-[#111111] underline decoration-2 underline-offset-4 hover:text-[#4C9AFF] focus-visible:outline focus-visible:outline-3 focus-visible:outline-[#4C9AFF] rounded-lg transition-colors"
            >
              See everything this platform offers ↓
            </a>
          </div>

          {/* 4 Rotated Sticker Tags in Pastel Colors */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-3xl mx-auto pt-2">
            {/* Sticker 1: Yellow */}
            <div 
              className="bg-[#FFD93D] border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] rounded-2xl p-3 sm:p-4 text-center transition-transform hover:scale-105"
              style={{ transform: 'rotate(-3deg)' }}
            >
              <div className="text-[#111111] font-black text-lg sm:text-xl">400 / 600</div>
              <div className="text-[#111111] font-bold text-xs mt-0.5">Words (10/15 M)</div>
            </div>

            {/* Sticker 2: Teal */}
            <div 
              className="bg-[#4DB6A0] border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] rounded-2xl p-3 sm:p-4 text-center transition-transform hover:scale-105"
              style={{ transform: 'rotate(2deg)' }}
            >
              <div className="text-[#111111] font-black text-lg sm:text-xl">5 Seconds</div>
              <div className="text-[#111111] font-bold text-xs mt-0.5">Crash-Safe Autosave</div>
            </div>

            {/* Sticker 3: Lavender */}
            <div 
              className="bg-[#C9B8FF] border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] rounded-2xl p-3 sm:p-4 text-center transition-transform hover:scale-105"
              style={{ transform: 'rotate(-1deg)' }}
            >
              <div className="text-[#111111] font-black text-lg sm:text-xl">Exam Sound</div>
              <div className="text-[#111111] font-bold text-xs mt-0.5">Real Hall Ambience</div>
            </div>

            {/* Sticker 4: Coral */}
            <div 
              className="bg-[#FF6B6B] border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] rounded-2xl p-3 sm:p-4 text-center transition-transform hover:scale-105"
              style={{ transform: 'rotate(3deg)' }}
            >
              <div className="text-[#111111] font-black text-lg sm:text-xl">Instant AI</div>
              <div className="text-[#111111] font-bold text-xs mt-0.5">Diagnostic Rubric</div>
            </div>
          </div>

          {/* Framed Doodle Illustration Card (CBT Screen Mockup) */}
          <div className="mt-12 max-w-2xl mx-auto relative text-left pr-3 pb-3">
            {/* Offset Shadow Block Behind */}
            <div className="absolute inset-0 bg-[#FFD93D] rounded-2xl border-[3px] border-[#111111] translate-x-3 translate-y-3 -z-10" />

            <div className="bg-[#FFFFFF] border-[3px] border-[#111111] rounded-2xl p-5 sm:p-6 shadow-[6px_6px_0px_#111111]">
              {/* Fake Terminal Top Bar */}
              <div className="flex items-center justify-between pb-3 border-b-[2px] border-[#111111] mb-4 gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-full bg-[#FF6B6B] border-[2px] border-[#111111]" />
                  <span className="w-3.5 h-3.5 rounded-full bg-[#FFD93D] border-[2px] border-[#111111]" />
                  <span className="w-3.5 h-3.5 rounded-full bg-[#4DB6A0] border-[2px] border-[#111111]" />
                  <span className="text-xs font-black uppercase text-[#111111] ml-2">
                    Paper 1: ESI • Question 1
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="bg-[#C9B8FF] border-[2px] border-[#111111] px-2.5 py-0.5 rounded-full text-xs font-extrabold text-[#111111] flex items-center gap-1">
                    <Clock className="w-3 h-3" /> 34:12 Remaining
                  </span>
                  <span className="bg-[#FFD93D] border-[2px] border-[#111111] px-2.5 py-0.5 rounded-full text-xs font-extrabold text-[#111111]">
                    487 / 600 Words
                  </span>
                </div>
              </div>

              {/* Sample Question Preview */}
              <div className="bg-[#FFFBF0] border-[2px] border-[#111111] rounded-xl p-3 mb-3">
                <p className="text-xs sm:text-sm font-bold text-[#111111] leading-relaxed">
                  "Discuss the macroeconomic impact of India's current account deficit and outline policy measures to boost export competitiveness." [15 Marks]
                </p>
              </div>

              {/* Sample Typed Answer Area with blinking cursor */}
              <div className="bg-[#FFFFFF] border-[2px] border-[#111111] rounded-xl p-3 min-h-[90px] text-xs font-mono text-slate-800 leading-relaxed relative">
                <p>
                  A sustainable Current Account Deficit (CAD) reflects capital inflows funding domestic investment. However, excessive widening triggers currency depreciation, imported inflation, and reserve depletion...
                </p>
                <span className="inline-block w-2 h-4 bg-[#111111] ml-1 align-middle animate-pulse" />
              </div>

              {/* Bottom Mini Badge */}
              <div className="mt-3 flex items-center justify-between text-[11px] font-bold text-slate-600">
                <span className="flex items-center gap-1 text-[#4DB6A0]">
                  <CheckCircle2 className="w-3.5 h-3.5 stroke-[3]" /> Crash-safe autosave active
                </span>
                <span className="bg-[#FFFBF0] border border-[#111111] px-2 py-0.5 rounded-md text-[10px]">
                  No Copy-Paste Allowed
                </span>
              </div>
            </div>
          </div>

        </section>

        {/* 4. PAPER SELECTION CARDS (List Rows) */}
        <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
          
          {/* Section Banner Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#FFD93D] border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] text-xs sm:text-sm font-black uppercase tracking-wider text-[#111111]">
              <Layers className="w-4 h-4 text-[#111111]" />
              <span>RBI Grade B Phase II Papers</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#111111] mt-3">
              Choose a Paper to Practice
            </h2>
            <p className="text-sm font-semibold text-slate-700 mt-1 max-w-md mx-auto">
              Each paper strictly enforces official sectional word limits, timer, and keyboard constraints.
            </p>
          </div>

          {/* List Rows */}
          <div className="space-y-4">
            {papers.map((p) => (
              <div
                key={p.id}
                onClick={() => onNavigate(isLoggedIn ? 'dashboard' : 'login')}
                className="bg-[#FFFFFF] border-[3px] border-[#111111] shadow-[6px_6px_0px_#111111] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer transition-all duration-150 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0px_#111111] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none min-h-[48px]"
              >
                {/* Left: Square Colored Icon Tile + Doodle Icon */}
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 ${p.tileColor} border-[3px] border-[#111111] shadow-[3px_3px_0px_#111111] rounded-xl flex items-center justify-center text-[#111111] shrink-0`}>
                    {p.id === 'esi' && (
                      /* Wheat / Growth Sprout Doodle */
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M7 20h10" />
                        <path d="M12 20v-8" />
                        <path d="M12 12c-3-2-4-6-2-9 3 0 5 3 4 9z" fill="#FFD93D" />
                        <path d="M12 15c3-2 4-6 2-9-3 0-5 3-4 9z" fill="#FFFFFF" />
                      </svg>
                    )}
                    {p.id === 'english' && (
                      /* Fountain Pen / Quill Doodle */
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 19l7-7 3 3-7 7-3-3z" />
                        <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" fill="#FFFFFF" />
                        <path d="M2 2l7.586 7.586" />
                        <circle cx="11" cy="11" r="2" fill="#111111" />
                      </svg>
                    )}
                    {p.id === 'fm' && (
                      /* Rupee Chart / Finance Doodle */
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="3" width="18" height="18" rx="2" fill="#FFFFFF" />
                        <path d="M6 8h8" />
                        <path d="M6 12h5" />
                        <path d="M9 8c2 0 3 1.5 3 3s-1 3-3 3H6" />
                        <path d="M9 14l5 6" />
                      </svg>
                    )}
                  </div>

                  {/* Middle Text Details */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="bg-[#FFFBF0] text-[#111111] border-[2px] border-[#111111] text-[11px] font-black px-2 py-0.5 rounded-md">
                        {p.code}
                      </span>
                      <span className="bg-[#FFD93D] text-[#111111] border-[2px] border-[#111111] text-[11px] font-black px-2 py-0.5 rounded-full">
                        {p.marks}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-[#111111]">
                      {p.title}
                    </h3>
                    <p className="text-xs sm:text-sm font-semibold text-slate-700">
                      {p.sub}
                    </p>
                  </div>
                </div>

                {/* Right Action Button */}
                <div className="shrink-0 self-end sm:self-center mt-2 sm:mt-0">
                  <button
                    type="button"
                    className="bg-[#4C9AFF] hover:bg-[#3b82f6] text-[#111111] border-[3px] border-[#111111] shadow-[3px_3px_0px_#111111] font-black text-xs sm:text-sm px-5 py-2.5 rounded-full flex items-center gap-1.5 transition-all min-h-[44px]"
                  >
                    <span>Start Practice</span>
                    <ArrowRight className="w-4 h-4 text-[#111111]" />
                  </button>
                </div>
              </div>
            ))}
          </div>

        </section>

        {/* 5. WHY PRACTICE HERE (4 Feature Cards) */}
        <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
          
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#FFD93D] border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] text-xs sm:text-sm font-black uppercase tracking-wider text-[#111111]">
              <Award className="w-4 h-4 text-[#111111]" />
              <span>Engineered For Exam Day Confidence</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#111111] mt-3">
              Why Practicing Here Prepares You Best
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Feature 1: Strict Keyboard */}
            <div className="bg-[#FFFFFF] border-[3px] border-[#111111] shadow-[6px_6px_0px_#111111] rounded-2xl p-5 flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#4DB6A0] border-[3px] border-[#111111] shadow-[3px_3px_0px_#111111] flex items-center justify-center shrink-0 text-[#111111]">
                <Keyboard className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-black text-[#111111]">
                  Strict CBT Keyboard Mode
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-relaxed">
                  No copy-pasting, formatting tricks, or auto-correct shortcuts — pure keyboard typing just like the real exam terminal.
                </p>
              </div>
            </div>

            {/* Feature 2: Exam Hall Ambience */}
            <div className="bg-[#FFFFFF] border-[3px] border-[#111111] shadow-[6px_6px_0px_#111111] rounded-2xl p-5 flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#C9B8FF] border-[3px] border-[#111111] shadow-[3px_3px_0px_#111111] flex items-center justify-center shrink-0 text-[#111111]">
                <Headphones className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-black text-[#111111]">
                  Exam Hall Ambience
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-relaxed">
                  Turn on authentic mechanical typing sounds in the background to build rock-solid focus against room noise.
                </p>
              </div>
            </div>

            {/* Feature 3: Word Counters & Autosave */}
            <div className="bg-[#FFFFFF] border-[3px] border-[#111111] shadow-[6px_6px_0px_#111111] rounded-2xl p-5 flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#FFD93D] border-[3px] border-[#111111] shadow-[3px_3px_0px_#111111] flex items-center justify-center shrink-0 text-[#111111]">
                <FileCheck className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-black text-[#111111]">
                  Real-Time Word Counters
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-relaxed">
                  Clear word count tracking for 400 (10M) and 600 (15M) words with automatic over-limit alerts and 5s crash-safe autosave.
                </p>
              </div>
            </div>

            {/* Feature 4: Instant AI Diagnostic */}
            <div className="bg-[#FFFFFF] border-[3px] border-[#111111] shadow-[6px_6px_0px_#111111] rounded-2xl p-5 flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#FF6B6B] border-[3px] border-[#111111] shadow-[3px_3px_0px_#111111] flex items-center justify-center shrink-0 text-[#111111]">
                <Award className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-black text-[#111111]">
                  AI Diagnostic Feedback
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-relaxed">
                  Detailed evaluation score breakdown covering conceptual accuracy, structure, scheme integration, and tone.
                </p>
              </div>
            </div>

          </div>

        </section>

        <PlatformFeaturesSection
          onStartPractice={() => onNavigate(isLoggedIn ? 'dashboard' : 'login')}
          onSignInPortal={() => onNavigate(isLoggedIn ? 'dashboard' : 'login')}
        />

        {/* 6. ANNOUNCEMENTS / ROADMAP / UPDATES TABBED PANEL */}
        <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
          
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#FFD93D] border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] text-xs sm:text-sm font-black uppercase tracking-wider text-[#111111]">
              <Sparkles className="w-4 h-4 text-[#111111]" />
              <span>Community & Platform Updates</span>
            </div>
          </div>

          <div className="bg-[#FFFFFF] border-[3px] border-[#111111] shadow-[6px_6px_0px_#111111] rounded-2xl p-5 sm:p-7">
            
            {/* Tabs Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-[#111111] pb-4 mb-6">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setActiveInfoTab('announcements')}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-black border-[3px] border-[#111111] transition-all cursor-pointer min-h-[44px] ${
                    activeInfoTab === 'announcements'
                      ? 'bg-[#FFD93D] text-[#111111] shadow-[4px_4px_0px_#111111]'
                      : 'bg-[#FFFFFF] text-[#111111] shadow-[2px_2px_0px_#111111] hover:bg-[#FFFBF0]'
                  }`}
                >
                  Announcements ({announcements.length})
                </button>
                <button
                  onClick={() => setActiveInfoTab('roadmap')}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-black border-[3px] border-[#111111] transition-all cursor-pointer min-h-[44px] ${
                    activeInfoTab === 'roadmap'
                      ? 'bg-[#FFD93D] text-[#111111] shadow-[4px_4px_0px_#111111]'
                      : 'bg-[#FFFFFF] text-[#111111] shadow-[2px_2px_0px_#111111] hover:bg-[#FFFBF0]'
                  }`}
                >
                  Roadmap ({roadmap.length})
                </button>
                <button
                  onClick={() => setActiveInfoTab('updates')}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-black border-[3px] border-[#111111] transition-all cursor-pointer min-h-[44px] ${
                    activeInfoTab === 'updates'
                      ? 'bg-[#FFD93D] text-[#111111] shadow-[4px_4px_0px_#111111]'
                      : 'bg-[#FFFFFF] text-[#111111] shadow-[2px_2px_0px_#111111] hover:bg-[#FFFBF0]'
                  }`}
                >
                  Updates ({updates.length})
                </button>
              </div>

              {/* Live Database Sync Pill */}
              <div className="bg-emerald-100 text-emerald-950 border-[2px] border-[#111111] px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-[2px_2px_0px_#111111]">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                <span>Live Database Sync</span>
              </div>
            </div>

            {/* Tab Contents with slight alternating note-tilt */}
            {activeInfoTab === 'announcements' && (
              <div className="space-y-4">
                {announcements.map((ann, idx) => (
                  <div 
                    key={ann.id} 
                    className="bg-[#FFFBF0] border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] p-4 sm:p-5 rounded-2xl transition-transform"
                    style={{ transform: idx % 2 === 0 ? 'rotate(-0.5deg)' : 'rotate(0.5deg)' }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                      <span className="font-black text-[#111111] text-sm sm:text-base">{ann.title}</span>
                      <span className="bg-[#C9B8FF] border-[2px] border-[#111111] text-[#111111] font-bold text-[10px] px-2.5 py-0.5 rounded-full">
                        {ann.date}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-relaxed">{ann.content}</p>
                  </div>
                ))}
              </div>
            )}

            {activeInfoTab === 'roadmap' && (
              <div className="space-y-4">
                {roadmap.map((item, idx) => (
                  <div 
                    key={item.id} 
                    className="bg-[#FFFBF0] border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row sm:items-start justify-between gap-3 transition-transform"
                    style={{ transform: idx % 2 === 0 ? 'rotate(-0.5deg)' : 'rotate(0.5deg)' }}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-[#111111] text-sm sm:text-base">{item.title}</span>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border-[2px] border-[#111111] uppercase ${
                          item.status === 'completed' 
                            ? 'bg-[#4DB6A0] text-[#111111]' 
                            : 'bg-[#FFD93D] text-[#111111]'
                        }`}>
                          {item.status}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-slate-700">{item.description}</p>
                    </div>
                    <span className="bg-[#FFFFFF] border-[2px] border-[#111111] text-[#111111] font-bold text-xs px-2.5 py-1 rounded-full shrink-0 self-start sm:self-auto">
                      {item.quarter}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {activeInfoTab === 'updates' && (
              <div className="space-y-4">
                {updates.map((upd, idx) => (
                  <div 
                    key={upd.id} 
                    className="bg-[#FFFBF0] border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] p-4 sm:p-5 rounded-2xl transition-transform"
                    style={{ transform: idx % 2 === 0 ? 'rotate(-0.5deg)' : 'rotate(0.5deg)' }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                      <span className="font-black text-[#111111] text-sm sm:text-base">{upd.title}</span>
                      <span className="bg-[#4C9AFF] border-[2px] border-[#111111] text-[#111111] text-xs font-black px-2.5 py-0.5 rounded-full">
                        {upd.version}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-700">{upd.description}</p>
                  </div>
                ))}
              </div>
            )}

          </div>

        </section>

        {/* 7. FAQ ACCORDION */}
        <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
          
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#FFD93D] border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] text-xs sm:text-sm font-black uppercase tracking-wider text-[#111111]">
              <HelpCircle className="w-4 h-4 text-[#111111]" />
              <span>Got Questions?</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#111111] mt-3">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3.5">
            {faqs.map((faq, idx) => {
              const isOpen = expandedFaq === idx;
              return (
                <div 
                  key={idx} 
                  className={`border-[3px] border-[#111111] shadow-[6px_6px_0px_#111111] rounded-2xl overflow-hidden transition-all duration-200 ${
                    isOpen ? 'bg-[#FFF3B0]' : 'bg-[#FFFFFF] hover:bg-[#FFFBF0]'
                  }`}
                >
                  <button
                    onClick={() => toggleFaq(idx)}
                    className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-3 cursor-pointer min-h-[48px]"
                  >
                    <span className="text-sm sm:text-base font-black text-[#111111] leading-snug">
                      {faq.q}
                    </span>
                    <div className="w-8 h-8 rounded-full border-[2px] border-[#111111] bg-[#FFFFFF] shadow-[2px_2px_0px_#111111] flex items-center justify-center shrink-0">
                      <ChevronDown className={`w-4 h-4 text-[#111111] stroke-[2.5] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                    </div>
                  </button>
                  
                  {isOpen && (
                    <div className="px-4 pb-5 sm:px-5 sm:pb-5 text-xs sm:text-sm font-semibold text-slate-800 leading-relaxed border-t-[2px] border-[#111111] pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

        </section>

        {/* 8. TIPS STRIP & WARNING / DISCLAIMER BOX */}
        <section className="py-6 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
          
          {/* Teal Info Strip */}
          <div className="bg-[#4DB6A0] text-[#111111] border-[3px] border-[#111111] shadow-[4px_4px_0px_#111111] rounded-2xl p-4 mb-4 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#FFFFFF] border-[2px] border-[#111111] flex items-center justify-center shrink-0">
              <Lightbulb className="w-4 h-4 text-[#111111]" />
            </div>
            <p className="text-xs sm:text-sm font-bold leading-relaxed">
              <strong>Quick Tip:</strong> Your written drafts are continuously saved to local storage and the database every 5 seconds. If your draft ever seems hidden, simply log in and hit resume!
            </p>
          </div>

          {/* Coral Red Warning / Disclaimer Box */}
          <div className="bg-[#FF6B6B] text-[#111111] border-[3px] border-[#111111] shadow-[6px_6px_0px_#111111] rounded-2xl p-5 sm:p-6 space-y-1.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#111111] stroke-[2.5]" />
              <h3 className="text-sm sm:text-base font-black">
                Official Examination & Independent Preparation Notice
              </h3>
            </div>
            <p className="text-xs sm:text-sm font-bold leading-relaxed text-slate-900">
              Independent preparation simulator. Not affiliated with, authorized, or endorsed by the Reserve Bank of India (RBI). Designed strictly for candidate practice under authentic CBT constraints.
            </p>
          </div>

        </section>

      </main>

      {/* 9. FOOTER */}
      <footer className="border-t-[3px] border-[#111111] bg-[#FFFBF0] py-8 px-4 sm:px-6 lg:px-8 text-center text-xs text-[#111111]">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Brand & Name */}
          <div className="flex items-center gap-2 font-black text-sm">
            <div className="w-7 h-7 bg-[#FFD93D] border-[2px] border-[#111111] shadow-[2px_2px_0px_#111111] rounded-lg flex items-center justify-center p-0.5">
              <BrandLogo iconOnly size="sm" />
            </div>
            <span>RBI Grade B Phase II Descriptive Simulator</span>
          </div>

          {/* Legal Links */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-bold text-[#111111]">
            <button 
              onClick={() => openLegalModal('disclaimer')} 
              className="underline decoration-2 hover:text-[#4C9AFF] cursor-pointer"
            >
              Exam Disclaimer
            </button>
            <button 
              onClick={() => openLegalModal('terms')} 
              className="underline decoration-2 hover:text-[#4C9AFF] cursor-pointer"
            >
              Terms of Use
            </button>
            <button 
              onClick={() => openLegalModal('privacy')} 
              className="underline decoration-2 hover:text-[#4C9AFF] cursor-pointer"
            >
              Data Privacy
            </button>
            <button 
              onClick={() => openLegalModal('contact')} 
              className="underline decoration-2 hover:text-[#4C9AFF] cursor-pointer"
            >
              Support & Inquiries
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin-login')}
              className="underline decoration-2 text-slate-600 hover:text-[#111111] cursor-pointer"
            >
              Admin / old account sign in
            </button>
          </div>
        </div>

        {/* Human Touch Line & Copyright */}
        <div className="max-w-4xl mx-auto mt-5 pt-4 border-t-[2px] border-[#111111]/20 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-bold text-slate-700">
          <p>Built by an aspirant, for aspirants ☕❤️</p>
          <p>© 2026 DescriptoPro. All rights reserved.</p>
        </div>
      </footer>

      {/* 10. LEGAL POLICIES MODAL */}
      <LegalPoliciesModal
        isOpen={isLegalModalOpen}
        onClose={() => setIsLegalModalOpen(false)}
        initialTab={legalTab}
      />

    </div>
  );
}
