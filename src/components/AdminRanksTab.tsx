/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Award,
  Plus,
  Trash2,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  ArrowUp,
  ArrowDown,
  Info,
  Sliders,
  Trophy
} from 'lucide-react';
import {
  RankTierConfig,
  DEFAULT_RANK_TIERS,
  normalizeRankTiers,
  getRankInfo
} from '../utils/journeyProgress';
import { getRankTiers, saveRankTiers } from '../utils/storage';
import RankCard from './RankCard';
import AdminCandidateRanksSection from './AdminCandidateRanksSection';

const PRESET_MILESTONE_RANKS: RankTierConfig[] = [
  { id: 'rank-1', title: 'First-Step Scribbler', badge: '🌱', min: 1, max: 4 },
  { id: 'rank-2', title: '5-Script Challenger', badge: '✍️', min: 5, max: 9 },
  { id: 'rank-3', title: 'Consistent Contender', badge: '📘', min: 10, max: 19 },
  { id: 'rank-4', title: 'Policy Strategist', badge: '🏛️', min: 20, max: 34 },
  { id: 'rank-5', title: 'Central Bank Scholar', badge: '👑', min: 35, max: 49 },
  { id: 'rank-6', title: 'RBI Grade B Legend', badge: '🦅', min: 50, max: null },
];

const SUGGESTED_BADGES = ['🌱', '✍️', '📘', '🏛️', '👑', '🦅', '🔥', '⭐', '🎯', '🚀', '💎', '🏆', '🎓', '⚡', '🛡️'];

export default function AdminRanksTab() {
  const [tiers, setTiers] = useState<RankTierConfig[]>(() => getRankTiers());
  const [previewAnswerCount, setPreviewAnswerCount] = useState<number>(1);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Quick-add form state
  const [newMin, setNewMin] = useState<string>('');
  const [newTitle, setNewTitle] = useState<string>('');
  const [newBadge, setNewBadge] = useState<string>('🏆');

  useEffect(() => {
    const handleUpdate = () => {
      setTiers(getRankTiers());
    };
    window.addEventListener('rbi_database_updated', handleUpdate);
    return () => window.removeEventListener('rbi_database_updated', handleUpdate);
  }, []);

  const normalizedPreviewTiers = useMemo(() => {
    return normalizeRankTiers(tiers);
  }, [tiers]);

  const previewRankInfo = useMemo(() => {
    return getRankInfo(previewAnswerCount, normalizedPreviewTiers);
  }, [previewAnswerCount, normalizedPreviewTiers]);

  const handleTierChange = (id: string, field: 'title' | 'badge' | 'min', value: string | number) => {
    setErrorMessage('');
    setSaveSuccess(false);
    setTiers(prev =>
      prev.map(t => {
        if (t.id !== id) return t;
        if (field === 'min') {
          const parsed = Math.max(0, Math.floor(Number(value) || 0));
          return { ...t, min: parsed };
        }
        return { ...t, [field]: String(value) };
      })
    );
  };

  const handleSortAndNormalize = () => {
    setTiers(prev => normalizeRankTiers(prev));
  };

  const handleAddTier = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSaveSuccess(false);

    const trimmedTitle = newTitle.trim();
    if (!trimmedTitle) {
      setErrorMessage('Please enter a Rank / Level Title (e.g., "Rising Scribbler").');
      return;
    }

    const minVal = Math.max(0, Math.floor(Number(newMin) || 0));
    if (tiers.some(t => Number(t.min) === minVal)) {
      setErrorMessage(`A rank level for ${minVal} answers already exists. Edit the existing row or choose a different answer count.`);
      return;
    }

    const added: RankTierConfig = {
      id: `rank-${Date.now()}`,
      title: trimmedTitle,
      badge: newBadge.trim() || '🏅',
      min: minVal,
      max: null
    };

    const updated = normalizeRankTiers([...tiers, added]);
    setTiers(updated);
    setNewTitle('');
    setNewMin('');
    setPreviewAnswerCount(minVal);
  };

  const handleDeleteTier = (id: string) => {
    if (tiers.length <= 1) {
      setErrorMessage('At least 1 rank tier must remain in the portal.');
      return;
    }
    setErrorMessage('');
    setSaveSuccess(false);
    setTiers(prev => normalizeRankTiers(prev.filter(t => t.id !== id)));
  };

  const handleApplyPreset = (preset: RankTierConfig[]) => {
    setErrorMessage('');
    setSaveSuccess(false);
    const normalized = normalizeRankTiers(preset);
    setTiers(normalized);
  };

  const handleSaveAll = () => {
    setErrorMessage('');
    if (tiers.some(t => !t.title.trim())) {
      setErrorMessage('Every rank level must have a non-empty title before saving.');
      return;
    }
    const saved = saveRankTiers(tiers);
    setTiers(saved);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3500);
  };

  const maxSliderValue = useMemo(() => {
    const highest = normalizedPreviewTiers[normalizedPreviewTiers.length - 1]?.min || 50;
    return Math.max(highest + 10, 30);
  }, [normalizedPreviewTiers]);

  return (
    <div className="space-y-6">
      {/* Top Banner & Action Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
              <Award className="w-4 h-4" />
            </span>
            <h2 className="text-base font-bold text-slate-900">
              Candidate Answer-Writing Levels &amp; Rank Progression
            </h2>
          </div>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Configure what candidates are called when they write <strong>1 answer</strong>, <strong>5 answers</strong>, <strong>10 answers</strong>, and beyond. Ranks automatically sort by minimum answers and sync live to the Student Dashboard Rank Card.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleApplyPreset(PRESET_MILESTONE_RANKS)}
            className="px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50/70 hover:bg-amber-100/80 text-amber-900 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            Load 1-Ans / 5-Ans Milestones
          </button>

          <button
            type="button"
            onClick={() => handleApplyPreset(DEFAULT_RANK_TIERS)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            Reset to Default Tiers
          </button>

          <button
            type="button"
            onClick={handleSaveAll}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            Save &amp; Publish Ranks
          </button>
        </div>
      </div>

      {/* Feedback Alerts */}
      {errorMessage && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between">
          <span>{errorMessage}</span>
          <button
            onClick={() => setErrorMessage('')}
            className="text-rose-500 hover:text-rose-700 font-bold ml-4 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {saveSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Rank progression levels saved and broadcast live to all candidate dashboards!</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols): Editable Rank Table + Add New Level */}
        <div className="lg:col-span-7 space-y-5">
          {/* Existing Tiers Editor */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Configured Rank Ladder ({normalizedPreviewTiers.length} Levels)
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Edit the minimum answers required, rank title, or badge icon for any tier below.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSortAndNormalize}
                className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
              >
                Auto-Sort by Answers
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {tiers.map((tier, idx) => {
                const normalizedMatch = normalizedPreviewTiers.find(n => n.id === tier.id) || tier;
                const rangeLabel =
                  normalizedMatch.max !== null
                    ? `${normalizedMatch.min} – ${normalizedMatch.max} Answers`
                    : `${normalizedMatch.min}+ Answers (Max Tier)`;

                return (
                  <div
                    key={tier.id}
                    className="p-4 hover:bg-slate-50/70 transition-colors flex flex-col sm:flex-row sm:items-center gap-3"
                  >
                    {/* Tier Number Pill */}
                    <div className="flex items-center gap-2 sm:w-24 shrink-0">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-amber-300 font-bold text-[11px] tracking-wide">
                        Tier {idx + 1}
                      </span>
                    </div>

                    {/* Badge Input */}
                    <div className="w-20 shrink-0">
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Badge
                      </label>
                      <input
                        type="text"
                        value={tier.badge}
                        onChange={(e) => handleTierChange(tier.id, 'badge', e.target.value)}
                        className="w-full text-center text-lg bg-white border border-slate-200 rounded-xl py-1.5 px-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                        maxLength={4}
                        title="Emoji or short badge icon"
                      />
                    </div>

                    {/* Min Answers Input */}
                    <div className="w-32 shrink-0">
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Min Answers
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          min={0}
                          max={9999}
                          value={tier.min}
                          onChange={(e) => handleTierChange(tier.id, 'min', e.target.value)}
                          onBlur={handleSortAndNormalize}
                          className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-3 pr-10 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-400">
                          Ans
                        </span>
                      </div>
                    </div>

                    {/* Rank Title Input */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[10px] font-bold uppercase text-slate-400">
                          Rank / Level Name
                        </label>
                        <span className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                          {rangeLabel}
                        </span>
                      </div>
                      <input
                        type="text"
                        value={tier.title}
                        onChange={(e) => handleTierChange(tier.id, 'title', e.target.value)}
                        placeholder="e.g., Novice Scribbler"
                        className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                        maxLength={50}
                      />
                    </div>

                    {/* Preview / Delete Actions */}
                    <div className="flex items-center gap-1.5 sm:pt-4 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewAnswerCount(Number(tier.min) || 0)}
                        className="px-2.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-600 transition-colors cursor-pointer"
                        title="Preview this level on the card"
                      >
                        Test
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTier(tier.id)}
                        disabled={tiers.length <= 1}
                        className="p-2 rounded-xl border border-rose-100 text-rose-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-30 transition-colors cursor-pointer"
                        title="Remove rank tier"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add New Rank Level Form */}
          <form
            onSubmit={handleAddTier}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-indigo-600" />
                Add Custom Rank / Milestone
              </h3>
              <span className="text-[11px] text-slate-400">
                Automatically slots into the right level order
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Badge
                </label>
                <input
                  type="text"
                  value={newBadge}
                  onChange={(e) => setNewBadge(e.target.value)}
                  className="w-full text-center text-base bg-slate-50 border border-slate-200 rounded-xl py-2 px-2 focus:bg-white focus:outline-none focus:border-indigo-500"
                  maxLength={4}
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Answers Written
                </label>
                <input
                  type="number"
                  min={0}
                  max={9999}
                  value={newMin}
                  onChange={(e) => setNewMin(e.target.value)}
                  placeholder="e.g. 1 or 5"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="sm:col-span-5">
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  What Candidate Will Be Called (Rank Title)
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., 5-Answer Policy Striker"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-500"
                  maxLength={50}
                />
              </div>

              <div className="sm:col-span-2 flex items-end">
                <button
                  type="submit"
                  className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
            </div>

            {/* Quick Emoji Picker */}
            <div className="flex items-center gap-1.5 flex-wrap pt-1">
              <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">
                Quick Badges:
              </span>
              {SUGGESTED_BADGES.map(emoji => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setNewBadge(emoji)}
                  className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center border transition-all cursor-pointer ${
                    newBadge === emoji
                      ? 'bg-indigo-50 border-indigo-400 scale-110 shadow-2xs'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </form>
        </div>

        {/* Right Column (5 cols): Interactive Live Preview of the Candidate Dashboard RankCard */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Live Student Dashboard Card Preview
                </h3>
              </div>
              <span className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                Simulating: {previewAnswerCount} {previewAnswerCount === 1 ? 'Answer' : 'Answers'}
              </span>
            </div>

            {/* Interactive Answer Count Simulator */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-600">
                  Test Candidate Answer Count:
                </span>
                <span className="font-black text-indigo-600">
                  {previewAnswerCount} Written {previewAnswerCount === 1 ? 'Script' : 'Scripts'}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={maxSliderValue}
                value={previewAnswerCount}
                onChange={(e) => setPreviewAnswerCount(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer"
              />
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">
                  Jump to:
                </span>
                {[0, 1, 5, 10, 15, 25, 50].map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setPreviewAnswerCount(val)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                      previewAnswerCount === val
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {val} {val === 1 ? 'Ans' : 'Ans'}
                  </button>
                ))}
              </div>
            </div>

            {/* Actual RankCard Component Rendered Live */}
            <div className="pt-1">
              <RankCard rankInfo={previewRankInfo} countedCount={previewAnswerCount} />
            </div>

            <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-3.5 flex items-start gap-2.5 text-[11px] text-indigo-950 leading-relaxed">
              <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <strong>How Thresholds Work:</strong> If Tier 1 starts at <strong>1 Answer</strong>, a new user with <strong>0 answers</strong> sees <em>&ldquo;Write 1 more answer to reach {normalizedPreviewTiers[0]?.title || 'Tier 1'}!&rdquo;</em> and unlocks Tier 1 as soon as their first script is submitted.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Candidate Rank & Level Standings Roster */}
      <AdminCandidateRanksSection
        tiers={normalizedPreviewTiers}
        onPreviewCount={setPreviewAnswerCount}
      />
    </div>
  );
}
