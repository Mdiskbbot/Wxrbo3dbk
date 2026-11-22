/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Attempt } from '../types';

export interface RankTierConfig {
  id: string;
  title: string;
  badge: string;
  min: number;
  max: number | null;
}

export interface RankInfo {
  title: string;
  badge: string;
  level: number;
  min: number;
  max: number | null;
  nextRankTitle: string | null;
  remainingToNext: number;
  percent: number;
  allTiers: RankTierConfig[];
}

export const DEFAULT_RANK_TIERS: RankTierConfig[] = [
  { id: 'rank-1', title: 'Aspirant', badge: '🌱', min: 0, max: 4 },
  { id: 'rank-2', title: 'Analyst', badge: '📜', min: 5, max: 14 },
  { id: 'rank-3', title: 'Assistant Manager', badge: '✒️', min: 15, max: 29 },
  { id: 'rank-4', title: 'Manager', badge: '🏛️', min: 30, max: 59 },
  { id: 'rank-5', title: 'Officer', badge: '⭐', min: 60, max: 99 },
  { id: 'rank-6', title: 'Grade B Officer', badge: '👑', min: 100, max: null }
];

export const RANKS = DEFAULT_RANK_TIERS;

export function normalizeRankTiers(tiers?: RankTierConfig[] | null): RankTierConfig[] {
  const source = Array.isArray(tiers) && tiers.length > 0 ? tiers : DEFAULT_RANK_TIERS;
  const cleaned = source
    .filter(t => t && typeof t.title === 'string' && t.title.trim().length > 0)
    .map((t, idx) => ({
      id: t.id || `rank-${idx + 1}`,
      title: t.title.trim(),
      badge: (t.badge || '⭐').trim(),
      min: Math.max(0, Math.floor(Number(t.min) || 0)),
      max: null as number | null
    }))
    .sort((a, b) => a.min - b.min);

  if (cleaned.length === 0) return DEFAULT_RANK_TIERS;

  // Deduplicate identical min thresholds by keeping last edited or incrementing
  const unique: RankTierConfig[] = [];
  for (const item of cleaned) {
    const existingIdx = unique.findIndex(u => u.min === item.min);
    if (existingIdx >= 0) {
      unique[existingIdx] = item;
    } else {
      unique.push(item);
    }
  }

  for (let i = 0; i < unique.length; i++) {
    if (i < unique.length - 1) {
      unique[i].max = Math.max(unique[i].min, unique[i + 1].min - 1);
    } else {
      unique[i].max = null;
    }
  }

  return unique;
}

export function getStoredRankTiers(): RankTierConfig[] {
  if (typeof window === 'undefined') return DEFAULT_RANK_TIERS;
  try {
    const raw = localStorage.getItem('rbi_rank_tiers');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return normalizeRankTiers(parsed);
      }
    }
  } catch {}
  return DEFAULT_RANK_TIERS;
}

export function getRankInfo(countedCount: number, customRanks?: RankTierConfig[]): RankInfo {
  const tiers = normalizeRankTiers(customRanks && customRanks.length > 0 ? customRanks : getStoredRankTiers());
  const current = Math.max(0, countedCount);

  // If the first rank requires > 0 answers (e.g., 1 answer) and the user has fewer answers:
  if (current < tiers[0].min) {
    const firstRank = tiers[0];
    const span = Math.max(1, firstRank.min);
    const percent = Math.min(100, Math.max(0, Math.round((current / span) * 100)));
    const remainingToNext = Math.max(0, firstRank.min - current);

    return {
      title: 'New Aspirant',
      badge: '🎯',
      level: 0,
      min: 0,
      max: firstRank.min - 1,
      nextRankTitle: firstRank.title,
      remainingToNext,
      percent,
      allTiers: tiers
    };
  }

  let currentRankIdx = 0;
  for (let i = tiers.length - 1; i >= 0; i--) {
    if (current >= tiers[i].min) {
      currentRankIdx = i;
      break;
    }
  }

  const currentRank = tiers[currentRankIdx];
  const nextRank = currentRankIdx < tiers.length - 1 ? tiers[currentRankIdx + 1] : null;

  let percent = 100;
  let remainingToNext = 0;

  if (nextRank && nextRank.min !== null) {
    const span = Math.max(1, nextRank.min - currentRank.min);
    const progress = current - currentRank.min;
    percent = Math.min(100, Math.max(0, Math.round((progress / span) * 100)));
    remainingToNext = Math.max(0, nextRank.min - current);
  }

  return {
    title: currentRank.title,
    badge: currentRank.badge,
    level: currentRankIdx + 1,
    min: currentRank.min,
    max: currentRank.max,
    nextRankTitle: nextRank ? nextRank.title : null,
    remainingToNext,
    percent,
    allTiers: tiers
  };
}

export interface DayStop {
  dayName: string;
  dayShort: string;
  dateStr: string;
  dateNum: number;
  isToday: boolean;
  isPast: boolean;
  isFuture: boolean;
  isDone: boolean;
  count: number;
}

export interface WeekJourneyData {
  days: DayStop[];
  activeDaysCount: number;
  hasWeeklySticker: boolean;
  todayCount: number;
  isTodayDone: boolean;
  bonusCount: number;
}

export function getWeekJourneyData(attempts: Attempt[]): WeekJourneyData {
  const counted = attempts;

  // Use Asia/Kolkata current date
  const now = new Date();
  const istDateString = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
  const [nowY, nowM, nowD] = istDateString.split('-').map(Number);
  const todayDateObj = new Date(nowY, nowM - 1, nowD);

  // Find Monday of the current week (Monday = 1, Sunday = 0)
  const currentDayOfWeek = todayDateObj.getDay(); // 0 is Sun, 1 is Mon
  const diffToMonday = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek;
  
  const mondayDate = new Date(todayDateObj);
  mondayDate.setDate(todayDateObj.getDate() + diffToMonday);

  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const fullDayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  // Map attempt count by YYYY-MM-DD
  const attemptMap: Record<string, number> = {};
  for (const att of counted) {
    try {
      const attDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(att.submittedAt));
      attemptMap[attDate] = (attemptMap[attDate] || 0) + 1;
    } catch {}
  }

  let activeDaysCount = 0;
  const days: DayStop[] = [];

  for (let i = 0; i < 7; i++) {
    const cur = new Date(mondayDate);
    cur.setDate(mondayDate.getDate() + i);

    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, '0');
    const d = String(cur.getDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${d}`;

    const isToday = dateStr === istDateString;
    const isPast = cur.getTime() < todayDateObj.getTime();
    const isFuture = cur.getTime() > todayDateObj.getTime();
    const count = attemptMap[dateStr] || 0;
    const isDone = count > 0;

    if (isDone) {
      activeDaysCount++;
    }

    days.push({
      dayName: fullDayNames[i],
      dayShort: dayNames[i],
      dateStr,
      dateNum: cur.getDate(),
      isToday,
      isPast,
      isFuture,
      isDone,
      count
    });
  }

  const todayCount = attemptMap[istDateString] || 0;
  const isTodayDone = todayCount > 0;
  const bonusCount = Math.max(0, todayCount - 1);

  return {
    days,
    activeDaysCount,
    hasWeeklySticker: activeDaysCount >= 4,
    todayCount,
    isTodayDone,
    bonusCount
  };
}

export interface QuestItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  isDone: boolean;
  actionText: string;
  actionType: 'standard' | 'precis' | 'tag';
  targetTag?: string;
}

export function getDailyQuests(attempts: Attempt[]): QuestItem[] {
  const counted = attempts;
  const weekData = getWeekJourneyData(attempts);

  // Quest 1: Write one answer today
  const q1Done = weekData.isTodayDone;

  // Quest 2: Try a précis this week
  const thisWeekDateStrings = new Set(weekData.days.map(d => d.dateStr));
  const precisThisWeek = counted.some(a => {
    if (a.attemptType !== 'precis' && !(a.tag && a.tag.toLowerCase().includes('precis'))) {
      return false;
    }
    try {
      const attDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(a.submittedAt));
      return thisWeekDateStrings.has(attDate);
    } catch {
      return false;
    }
  });

  // Quest 3: Revisit a quiet topic (syllabus tag least practiced in last 14 days)
  const fourteenDaysAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;
  const recentAttempts = counted.filter(a => new Date(a.submittedAt).getTime() >= fourteenDaysAgo);

  const tags = ['ESI', 'FM', 'English Writing Skills', 'Essay', 'Current Affairs'];
  const tagCounts: Record<string, number> = {
    ESI: 0,
    FM: 0,
    'English Writing Skills': 0,
    Essay: 0,
    'Current Affairs': 0
  };

  for (const a of recentAttempts) {
    if (a.tag && tagCounts[a.tag] !== undefined) {
      tagCounts[a.tag]++;
    }
  }

  const quietTag = [...tags].sort((a, b) => tagCounts[a] - tagCounts[b])[0] || 'ESI';

  return [
    {
      id: 'quest-today',
      title: 'Write 1 answer today',
      subtitle: q1Done ? 'Completed! Streak protected' : 'Build today’s habit milestone',
      badge: '✍️',
      isDone: q1Done,
      actionText: q1Done ? 'Done ✓' : 'Start now',
      actionType: 'standard'
    },
    {
      id: 'quest-precis',
      title: 'Try a précis this week',
      subtitle: precisThisWeek ? 'Completed! Crisp summarizing' : 'Practice Paper II summarization',
      badge: '✂️',
      isDone: precisThisWeek,
      actionText: precisThisWeek ? 'Done ✓' : 'Précis mode',
      actionType: 'precis'
    },
    {
      id: 'quest-quiet-tag',
      title: `Revisit ${quietTag}`,
      subtitle: `Practiced ${tagCounts[quietTag]} times recently`,
      badge: '🎯',
      isDone: false,
      actionText: `Select ${quietTag}`,
      actionType: 'tag',
      targetTag: quietTag
    }
  ];
}

export function getInkyQuote(isDoneToday: boolean, hasDraft: boolean, name: string): string {
  if (hasDraft) {
    return `Hey ${name}, your saved draft is waiting! Let's polish it.`;
  }
  
  const dayNum = new Date().getDate();
  
  if (isDoneToday) {
    const doneQuotes = [
      "That was a good one! High five! ⭐",
      "Consistency is your secret weapon. Well done!",
      "Today’s practice is secured. Proud of you!",
      "A great session logged today! Take a breather.",
      "Small daily drops fill the entire reservoir."
    ];
    return doneQuotes[dayNum % doneQuotes.length];
  }

  const pendingQuotes = [
    "A few honest lines beat a perfect plan.",
    "Ready when you are! Let's write one together.",
    "One prompt a day builds central bankers.",
    "Small steps, big ranks. You've got this!",
    "Clear your mind, take a breath, and begin."
  ];
  return pendingQuotes[dayNum % pendingQuotes.length];
}
