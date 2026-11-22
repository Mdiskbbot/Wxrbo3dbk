/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Search,
  Trophy,
  Award,
  TrendingUp,
  FileText,
  Eye,
  X,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { User, Attempt, Role } from '../types';
import { RankTierConfig, RankInfo, getRankInfo } from '../utils/journeyProgress';
import { getUsers, getAttempts } from '../utils/storage';

interface AdminCandidateRanksSectionProps {
  tiers: RankTierConfig[];
  onPreviewCount?: (count: number) => void;
}

interface CandidateRankRecord {
  user: User;
  writtenCount: number;
  descriptiveCount: number;
  precisCount: number;
  lastSubmittedAt: string | null;
  rankInfo: RankInfo;
}

export default function AdminCandidateRanksSection({
  tiers,
  onPreviewCount
}: AdminCandidateRanksSectionProps) {
  const [users, setUsers] = useState<User[]>(() => getUsers());
  const [attempts, setAttempts] = useState<Attempt[]>(() => getAttempts());
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedLevelFilter, setSelectedLevelFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'answers-desc' | 'answers-asc' | 'near-promotion' | 'name-asc'>('answers-desc');
  const [onlyActiveWithAnswers, setOnlyActiveWithAnswers] = useState<boolean>(false);

  useEffect(() => {
    const syncData = () => {
      setUsers(getUsers());
      setAttempts(getAttempts());
    };
    window.addEventListener('rbi_database_updated', syncData);
    return () => window.removeEventListener('rbi_database_updated', syncData);
  }, []);

  // Build candidate rank records using the exact same attempt matching & getRankInfo logic as the Student Dashboard
  const candidateRecords = useMemo<CandidateRankRecord[]>(() => {
    const students = (users || []).filter(u => u.role !== Role.ADMIN);

    return students.map(u => {
      const userAttempts = (attempts || []).filter(a => {
        if (a.userId === u.id) return true;
        if (
          u.username &&
          a.studentName &&
          a.studentName.trim().toLowerCase() === u.username.trim().toLowerCase()
        ) {
          return true;
        }
        if (
          u.name &&
          a.studentName &&
          a.studentName.trim().toLowerCase() === u.name.trim().toLowerCase()
        ) {
          return true;
        }
        return false;
      });

      const writtenCount = userAttempts.length;
      let precisCount = 0;
      let latestMs = 0;
      let lastSubmittedAt: string | null = null;

      for (const att of userAttempts) {
        if (att.attemptType === 'precis' || (att.tag && att.tag.toLowerCase().includes('precis'))) {
          precisCount++;
        }
        const ms = new Date(att.submittedAt).getTime();
        if (!isNaN(ms) && ms > latestMs) {
          latestMs = ms;
          lastSubmittedAt = att.submittedAt;
        }
      }

      const descriptiveCount = Math.max(0, writtenCount - precisCount);
      const rankInfo = getRankInfo(writtenCount, tiers);

      return {
        user: u,
        writtenCount,
        descriptiveCount,
        precisCount,
        lastSubmittedAt,
        rankInfo
      };
    });
  }, [users, attempts, tiers]);

  // Count how many candidates fall into each configured tier (plus Level 0 if Tier 1 min > 0)
  const tierDistribution = useMemo(() => {
    const countsByLevel: Record<number, number> = {};
    for (const rec of candidateRecords) {
      countsByLevel[rec.rankInfo.level] = (countsByLevel[rec.rankInfo.level] || 0) + 1;
    }

    const cards: Array<{
      levelKey: string;
      levelNum: number;
      title: string;
      badge: string;
      rangeText: string;
      count: number;
    }> = [];

    if (tiers.length > 0 && tiers[0].min > 0) {
      cards.push({
        levelKey: '0',
        levelNum: 0,
        title: 'New Aspirant',
        badge: '🎯',
        rangeText: `0 – ${tiers[0].min - 1} Ans`,
        count: countsByLevel[0] || 0
      });
    }

    tiers.forEach((t, idx) => {
      const levelNum = idx + 1;
      const rangeText = t.max !== null ? `${t.min} – ${t.max} Ans` : `${t.min}+ Ans`;
      cards.push({
        levelKey: String(levelNum),
        levelNum,
        title: t.title,
        badge: t.badge,
        rangeText,
        count: countsByLevel[levelNum] || 0
      });
    });

    return cards;
  }, [candidateRecords, tiers]);

  // Filter and sort candidates
  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return candidateRecords
      .filter(rec => {
        if (onlyActiveWithAnswers && rec.writtenCount === 0) return false;
        if (selectedLevelFilter !== 'all' && String(rec.rankInfo.level) !== selectedLevelFilter) {
          return false;
        }
        if (q) {
          const matchName = rec.user.name?.toLowerCase().includes(q);
          const matchUsername = rec.user.username?.toLowerCase().includes(q);
          const matchEmail = rec.user.email?.toLowerCase().includes(q);
          const matchRank = rec.rankInfo.title.toLowerCase().includes(q);
          if (!matchName && !matchUsername && !matchEmail && !matchRank) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'answers-desc') {
          if (b.writtenCount !== a.writtenCount) return b.writtenCount - a.writtenCount;
          return (a.user.name || '').localeCompare(b.user.name || '');
        }
        if (sortBy === 'answers-asc') {
          if (a.writtenCount !== b.writtenCount) return a.writtenCount - b.writtenCount;
          return (a.user.name || '').localeCompare(b.user.name || '');
        }
        if (sortBy === 'near-promotion') {
          const aRem = a.rankInfo.nextRankTitle ? a.rankInfo.remainingToNext : 999999;
          const bRem = b.rankInfo.nextRankTitle ? b.rankInfo.remainingToNext : 999999;
          if (aRem !== bRem) return aRem - bRem;
          return b.writtenCount - a.writtenCount;
        }
        return (a.user.name || '').localeCompare(b.user.name || '');
      });
  }, [candidateRecords, onlyActiveWithAnswers, selectedLevelFilter, searchQuery, sortBy]);

  const totalCandidatesWithAnswers = useMemo(
    () => candidateRecords.filter(r => r.writtenCount > 0).length,
    [candidateRecords]
  );

  const totalAnswersAcrossCandidates = useMemo(
    () => candidateRecords.reduce((sum, r) => sum + r.writtenCount, 0),
    [candidateRecords]
  );

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden space-y-5 p-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
              <Trophy className="w-4 h-4" />
            </span>
            <h3 className="text-base font-bold text-slate-900">
              Candidate Rank &amp; Level Standings ({candidateRecords.length} Candidates)
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            Live leaderboard mapping every candidate&apos;s total written answers to their current Rank &amp; Level tier.
          </p>
        </div>

        {/* Summary KPI Pills */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-semibold flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-indigo-600" />
            <span>Active Writers:</span>
            <strong className="text-slate-900">{totalCandidatesWithAnswers}</strong>
            <span className="text-slate-400">/ {candidateRecords.length}</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-amber-600" />
            <span>Total Scripts Counted:</span>
            <strong className="font-mono">{totalAnswersAcrossCandidates}</strong>
          </div>
        </div>
      </div>

      {/* Tier Distribution Interactive Filter Cards */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <span>Filter by Rank Tier Distribution</span>
          {selectedLevelFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedLevelFilter('all')}
              className="text-indigo-600 hover:underline font-semibold normal-case cursor-pointer"
            >
              Show All Tiers
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
          <button
            type="button"
            onClick={() => setSelectedLevelFilter('all')}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
              selectedLevelFilter === 'all'
                ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                : 'bg-slate-50/70 hover:bg-slate-100 border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-base">👥</span>
              <span
                className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full ${
                  selectedLevelFilter === 'all'
                    ? 'bg-white/20 text-white'
                    : 'bg-white text-slate-700 border border-slate-200'
                }`}
              >
                {candidateRecords.length}
              </span>
            </div>
            <p className="text-xs font-bold mt-2 truncate">All Candidates</p>
            <p
              className={`text-[10px] font-mono ${
                selectedLevelFilter === 'all' ? 'text-slate-300' : 'text-slate-400'
              }`}
            >
              Every Level
            </p>
          </button>

          {tierDistribution.map(card => {
            const isSelected = selectedLevelFilter === card.levelKey;
            return (
              <button
                key={card.levelKey}
                type="button"
                onClick={() =>
                  setSelectedLevelFilter(prev => (prev === card.levelKey ? 'all' : card.levelKey))
                }
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-base">{card.badge}</span>
                  <span
                    className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : card.count > 0
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {card.count}
                  </span>
                </div>
                <p className="text-xs font-bold mt-2 truncate" title={card.title}>
                  {card.title}
                </p>
                <p
                  className={`text-[10px] font-mono ${
                    isSelected ? 'text-indigo-200' : 'text-slate-400'
                  }`}
                >
                  Lvl {card.levelNum} • {card.rangeText}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search, Filter & Sort Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50/70 p-3 rounded-xl border border-slate-200/80">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search candidate by name, @username, email, or rank title..."
            className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-8 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 cursor-pointer select-none bg-white border border-slate-200 px-3 py-2 rounded-xl">
            <input
              type="checkbox"
              checked={onlyActiveWithAnswers}
              onChange={e => setOnlyActiveWithAnswers(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Only with ≥1 Answer</span>
          </label>

          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value as any)}
            className="bg-white border border-slate-200 text-slate-800 text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            <option value="answers-desc">Sort: Most Answers (Highest Rank)</option>
            <option value="near-promotion">Sort: Closest to Next Rank</option>
            <option value="answers-asc">Sort: Fewest Answers First</option>
            <option value="name-asc">Sort: Candidate Name (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Candidate Rank Table */}
      <div className="border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Candidate</th>
                <th className="py-3 px-4">Current Rank / Level</th>
                <th className="py-3 px-4 text-center">Written Answers</th>
                <th className="py-3 px-4">Progress to Next Level</th>
                <th className="py-3 px-4">Last Written</th>
                {onPreviewCount && <th className="py-3 px-4 text-right">Card Preview</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={onPreviewCount ? 7 : 6} className="py-10 text-center text-slate-400">
                    No candidates match the selected rank filter or search query.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec, idx) => {
                  const { user, writtenCount, descriptiveCount, precisCount, lastSubmittedAt, rankInfo } = rec;

                  return (
                    <tr key={user.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono text-slate-400 font-semibold">
                        {idx + 1}
                      </td>

                      {/* Candidate Info */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{user.name || user.username}</div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          @{user.username}
                          {!user.isActive && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-sans text-[10px] font-semibold">
                              Pending/Inactive
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Current Rank Badge & Level */}
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-amber-50/70 border border-amber-200/80">
                          <span className="text-base leading-none">{rankInfo.badge}</span>
                          <div>
                            <div className="font-bold text-slate-900 leading-tight">
                              {rankInfo.title}
                            </div>
                            <div className="text-[10px] font-mono font-semibold text-amber-800">
                              Level {rankInfo.level}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Written Answers Count & Breakdown */}
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center justify-center px-2.5 py-1 rounded-lg font-mono font-black text-xs ${
                            writtenCount > 0
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                              : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          {writtenCount} {writtenCount === 1 ? 'Ans' : 'Ans'}
                        </span>
                        {writtenCount > 0 && (
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                            {descriptiveCount} Desc · {precisCount} Précis
                          </div>
                        )}
                      </td>

                      {/* Progress to Next Level */}
                      <td className="py-3 px-4 min-w-[180px]">
                        {rankInfo.nextRankTitle ? (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-slate-600 font-medium">
                                Next: <strong className="text-slate-800">{rankInfo.nextRankTitle}</strong>
                              </span>
                              <span className="font-mono font-bold text-indigo-600">
                                {rankInfo.percent}%
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-indigo-500 rounded-full transition-all"
                                style={{ width: `${rankInfo.percent}%` }}
                              />
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Needs <strong>{rankInfo.remainingToNext}</strong> more{' '}
                              {rankInfo.remainingToNext === 1 ? 'answer' : 'answers'}
                            </div>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Max Rank Achieved
                          </span>
                        )}
                      </td>

                      {/* Last Written */}
                      <td className="py-3 px-4 text-[11px] text-slate-500 font-mono">
                        {lastSubmittedAt ? (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {new Date(lastSubmittedAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      {/* Preview Button */}
                      {onPreviewCount && (
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onPreviewCount(writtenCount)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 font-semibold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                            title="Simulate this candidate's answer count on the live Rank Card preview above"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Preview
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
