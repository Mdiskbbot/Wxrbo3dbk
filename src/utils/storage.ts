/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User, Attempt, Announcement, SystemUpdate, RoadmapItem, Role, PresetQuestion, UnlockCode, PrecisPassage } from '../types';
import { db } from '../lib/firebase';
import { collection, doc, setDoc, getDocs, onSnapshot, deleteDoc } from 'firebase/firestore';

import { INITIAL_PRESET_PASSAGES } from '../config/precisConfig';
import { countWords } from './wordCounter';
import { DEFAULT_RANK_TIERS, normalizeRankTiers, getStoredRankTiers, RankTierConfig } from './journeyProgress';

const ALL_PRESET_QUESTIONS: PresetQuestion[] = [];

const INITIAL_UNLOCK_CODES: UnlockCode[] = [
  {
    id: 'code-1',
    code: 'UNLOCK2026',
    bonusCredits: 5,
    description: 'Admin Special Access Code (5 Evaluations)',
    createdAt: '2026-06-30T00:00:00Z'
  },
  {
    id: 'code-2',
    code: 'RBI2026',
    bonusCredits: 10,
    description: 'RBI Grade B Candidate Pass (10 Evaluations)',
    createdAt: '2026-06-30T00:00:00Z'
  },
  {
    id: 'code-3',
    code: 'SOHEB2026',
    bonusCredits: 20,
    description: 'Admin Master Pass (20 Evaluations)',
    createdAt: '2026-06-30T00:00:00Z'
  }
];

const INITIAL_PRESET_QUESTIONS: PresetQuestion[] = ALL_PRESET_QUESTIONS;

const INITIAL_USERS: User[] = [
  {
    id: 'user-admin',
    username: 'aksofnight',
    name: 'System Administrator',
    role: Role.ADMIN,
    isActive: true,
    totalAttempts: 0,
    createdAt: '2026-01-10T10:00:00Z',
  },
  {
    id: 'user-demo',
    username: 'new2026',
    name: 'Demo Candidate',
    role: Role.STUDENT,
    isActive: true,
    totalAttempts: 0,
    createdAt: '2026-06-30T00:00:00Z'
  }
];

const INITIAL_ATTEMPTS: Attempt[] = [
  {
    id: 'attempt-1',
    userId: 'user-demo',
    studentName: 'Demo Candidate',
    question: 'Analyze the impact of global supply chain disruptions on India\'s current account deficit and suggest strategic measures to mitigate these risks.',
    marks: 15,
    answer: `Global supply chain disruptions, intensified by geopolitical conflicts, climate shocks, and sudden protectionist policies, have a profound impact on India's macroeconomic stability, specifically through the Current Account Deficit (CAD). 

1. Impact on the Trade Balance:
India is a heavy importer of crude oil, electronic components, vegetable oils, and gold. Supply disruptions lead to a massive surge in commodity prices, particularly Brent crude. Since India's oil demand is highly inelastic, a spike in global energy prices increases the import bill exponentially. For instance, when energy corridors are congested or disrupted, shipping costs and insurance premiums rise, directly escalating the cost, insurance, and freight (CIF) values of essential imports.

2. Export Constraints:
While global prices increase, Indian exporters struggle due to container shortages and port congestion. Key sectors such as engineering goods, pharmaceuticals, and textiles experience delayed shipments. Without reliable logistics, Indian exporters cannot meet tight delivery timelines, leading to a loss of global market share to regional competitors.

3. Intermediate Goods and Input Costs:
India's domestic manufacturing is deeply integrated into global chains. Sectors like automobiles and electronics rely on semiconductor imports, while the pharmaceutical hub relies on Active Pharmaceutical Ingredients (APIs) from overseas. Supply bottlenecks in these intermediate items slow down domestic production, curbing exportable surpluses and making imports of finished products more attractive, which further worsens the trade balance.

4. Mitigation Measures:
To insulate India's CAD from global shocks, several multi-pronged strategies must be executed:
- Diversification of Trade Partners: Reducing over-reliance on a single geographical region for critical goods like semiconductor chips or APIs is vital.
- Strengthening Domestic Infrastructure: Accelerating the PM Gati Shakti National Master Plan to improve multimodal logistics will decrease local container transit times and costs.
- Promoting Local Manufacturing: Expanding the Production Linked Incentive (PLI) schemes across critical manufacturing sectors will foster self-reliance.
- Hedging Energy Risks: Promoting transition to green hydrogen, electric vehicles, and domestic renewable sources to systematically reduce long-term oil import dependence.

In conclusion, while global supply shocks present significant headwinds to India's trade accounts, proactive structural adjustments in logistics, domestic supply lines, and energy independence are indispensable to maintaining the CAD within manageable limits.`,
    wordCount: 388,
    timeTakenSeconds: 1620,
    submittedAt: '2026-06-25T11:45:00-07:00',
    tag: 'ESI',
    wpm: 14,
  }
];

const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-1',
    title: 'RBI Grade B Phase II Descriptive Simulator Active',
    content: 'We have updated the practice interface to match the actual CBT layout used in the official RBI Grade B Phase II examinations. Focus on direct writing, watch the live word limits (400 words for 10 Marks, 600 words for 15 Marks), and export clean PDF reports of your practice.',
    date: '2026-06-28',
    isImportant: true,
  },
  {
    id: 'ann-2',
    title: 'Autosave Protection Enabled',
    content: 'Our autosave engine operates every 5 seconds. If you accidentally close your browser, switch tabs, or lose internet connection, your written script remains perfectly safe. Simply log back in to recover your draft instantly.',
    date: '2026-06-29',
    isImportant: false,
  }
];

const INITIAL_ROADMAP: RoadmapItem[] = [
  {
    id: 'road-1',
    title: 'Optional AI Evaluation & Diagnostics',
    description: 'Enabling on-demand grammatical, structural, and conceptual feedback using state-of-the-art LLM prompts without changing the focus-mode nature of the practice window.',
    status: 'planned',
    quarter: 'Q3 2026',
    category: 'Analysis'
  },
  {
    id: 'road-2',
    title: 'Official Descriptive Answers Repository',
    description: 'Providing structural outlines, model key phrases, and official RBI annual report reference points for standard syllabus topics.',
    status: 'in-progress',
    quarter: 'Q3 2026',
    category: 'Resources'
  }
];

const INITIAL_UPDATES: SystemUpdate[] = [
  {
    id: 'upd-1',
    version: 'v1.4.0',
    date: '2026-06-28',
    title: 'Official Examination CBT Skin Release',
    description: 'Polished the exam interface to strictly mirror government computer-based testing layouts.',
    type: 'feature'
  }
];

export function getStoredData<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error('Error reading localStorage key', key, error);
    return defaultValue;
  }
}

export function setStoredData<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('Error writing localStorage key', key, error);
  }
}

// Session Persistence across browser restarts / years
export function getSessionUser(): User | null {
  return getStoredData<User | null>('rbi_session_user', null);
}

export function setSessionUser(user: User | null): void {
  if (user) {
    setStoredData('rbi_session_user', user);
  } else {
    try {
      localStorage.removeItem('rbi_session_user');
    } catch (e) {
      console.error('Error removing session user', e);
    }
  }
}

// Smart Union Merge Functions to Ensure Zero Data Loss
export function mergeUsers(existing: User[], incoming: User[]): User[] {
  const map = new Map<string, User>();
  (existing || []).forEach(u => {
    if (u && u.id) map.set(u.id, u);
  });
  (incoming || []).forEach(u => {
    if (u && u.id) {
      const prev = map.get(u.id);
      if (!prev) {
        map.set(u.id, u);
      } else {
        map.set(u.id, {
          ...prev,
          ...u,
          isActive: prev.isActive || u.isActive,
          status: (prev.status === 'active' || u.status === 'active') ? 'active' : (u.status || prev.status),
          extraEvaluationCredits: Math.max(prev.extraEvaluationCredits || 0, u.extraEvaluationCredits || 0),
          totalAttempts: Math.max(prev.totalAttempts || 0, u.totalAttempts || 0)
        });
      }
    }
  });
  return Array.from(map.values());
}

export function filterAndDeduplicateAttempts(attempts: Attempt[]): Attempt[] {
  if (!Array.isArray(attempts)) return [];

  // Cutoff date: 19 Oct 2026 00:00:00 IST
  const minDate = new Date('2026-10-19T00:00:00+05:30').getTime();

  // 1. Remove answers written before 19 Oct 2026
  const dateFiltered = attempts.filter(a => {
    if (!a || !a.submittedAt) return false;
    const t = new Date(a.submittedAt).getTime();
    return !isNaN(t) && t >= minDate;
  });

  // 2. Sort chronologically (earliest first) to preserve original answer
  dateFiltered.sort((a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime());

  // 3. Keep original answer for same user + question + wordCount, remove duplicates
  const seen = new Set<string>();
  const cleaned: Attempt[] = [];

  for (const a of dateFiltered) {
    const uid = (a.userId || a.studentName || '').trim().toLowerCase();
    const q = (a.question || '').trim().toLowerCase();
    const wc = a.wordCount !== undefined ? a.wordCount : countWords(a.answer || '');
    const key = `${uid}|${q}|${wc}`;

    if (!seen.has(key)) {
      seen.add(key);
      cleaned.push(a);
    }
  }

  // Sort descending by submittedAt for display (newest first)
  cleaned.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

  return cleaned;
}

export function mergeAttempts(existing: Attempt[], incoming: Attempt[]): Attempt[] {
  const map = new Map<string, Attempt>();
  (existing || []).forEach(a => {
    if (a && a.id) map.set(a.id, a);
  });
  (incoming || []).forEach(a => {
    if (a && a.id) {
      const prev = map.get(a.id);
      if (!prev) {
        map.set(a.id, a);
      } else {
        map.set(a.id, { ...prev, ...a });
      }
    }
  });
  return filterAndDeduplicateAttempts(Array.from(map.values()));
}

// Utility to strip any undefined fields so Firestore setDoc never throws Unsupported field value: undefined
export function cleanForFirestore<T>(data: T): T {
  if (data === null || data === undefined) return data;
  return JSON.parse(JSON.stringify(data));
}

export function mergeQuestions(existing: PresetQuestion[], incoming: PresetQuestion[]): PresetQuestion[] {
  const map = new Map<string, PresetQuestion>();
  // Seed with all official preset questions as base
  ALL_PRESET_QUESTIONS.forEach(q => {
    if (q && q.id) {
      const cleaned: any = { ...q };
      delete cleaned.modelAnswer;
      map.set(q.id, cleanForFirestore(cleaned));
    }
  });
  (existing || []).forEach(q => {
    if (q && q.id) {
      const prev = map.get(q.id);
      const merged: any = { ...prev, ...q };
      delete merged.modelAnswer;
      map.set(q.id, cleanForFirestore(merged));
    }
  });
  (incoming || []).forEach(q => {
    if (q && q.id) {
      const prev = map.get(q.id);
      const merged: any = { ...prev, ...q };
      delete merged.modelAnswer;
      map.set(q.id, cleanForFirestore(merged));
    }
  });
  return Array.from(map.values());
}

export function mergePrecisPassages(existing: PrecisPassage[], incoming: PrecisPassage[]): PrecisPassage[] {
  const map = new Map<string, PrecisPassage>();
  INITIAL_PRESET_PASSAGES.forEach(p => {
    if (p && p.id) map.set(p.id, cleanForFirestore(p));
  });
  (existing || []).forEach(p => {
    if (p && p.id) {
      const prev = map.get(p.id);
      map.set(p.id, cleanForFirestore({ ...prev, ...p }));
    }
  });
  (incoming || []).forEach(p => {
    if (p && p.id) {
      const prev = map.get(p.id);
      map.set(p.id, cleanForFirestore({ ...prev, ...p }));
    }
  });
  return Array.from(map.values());
}


// Real-time Firestore Subscriptions with debounced batch notifying
let isSeeded = false;

export function subscribeToFirestore(onDataChange: () => void): () => void {
  const unsubscribers: (() => void)[] = [];
  let debounceTimeout: NodeJS.Timeout | null = null;

  const notifyChange = () => {
    if (debounceTimeout) clearTimeout(debounceTimeout);
    debounceTimeout = setTimeout(() => {
      onDataChange();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('rbi_database_updated'));
      }
    }, 100);
  };

  const createSnapshotErrorHandler = (tag: string) => (err: any) => {
    const msg = err?.message || String(err || '');
    if (
      err?.code === 'cancelled' ||
      err?.code === 'unavailable' ||
      msg.includes('CANCELLED') ||
      msg.includes('idle stream') ||
      msg.includes('Timed out waiting for new targets')
    ) {
      // Normal Firestore stream timeout / idle disconnect; SDK handles auto-reconnect
      return;
    }
    console.warn(`Firestore ${tag} listener:`, err);
  };

  try {
    // Users Listener
    unsubscribers.push(
      onSnapshot(collection(db, 'users'), (snapshot) => {
        const remoteUsers: User[] = snapshot.docs.map(d => ({ ...(d.data() as User), id: (d.data() as User).id || d.id }));
        if (remoteUsers.length > 0) {
          const merged = mergeUsersWithLocal(remoteUsers, getStoredData<User[]>('rbi_users', []), true);
          setStoredData('rbi_users', merged);
          notifyChange();
        }
      }, createSnapshotErrorHandler('users'))
    );

    // Attempts Listener
    unsubscribers.push(
      onSnapshot(collection(db, 'attempts'), (snapshot) => {
        const remoteAttempts: Attempt[] = snapshot.docs.map(d => d.data() as Attempt);
        const cleaned = filterAndDeduplicateAttempts(remoteAttempts);
        setStoredData('rbi_attempts', cleaned);
        notifyChange();
      }, createSnapshotErrorHandler('attempts'))
    );

    // Announcements Listener
    unsubscribers.push(
      onSnapshot(collection(db, 'announcements'), (snapshot) => {
        const remote: Announcement[] = snapshot.docs.map(d => d.data() as Announcement);
        setStoredData('rbi_announcements', remote);
        notifyChange();
      }, createSnapshotErrorHandler('announcements'))
    );

    // Roadmap Listener
    unsubscribers.push(
      onSnapshot(collection(db, 'roadmap'), (snapshot) => {
        const remote: RoadmapItem[] = snapshot.docs.map(d => d.data() as RoadmapItem);
        setStoredData('rbi_roadmap', remote);
        notifyChange();
      }, createSnapshotErrorHandler('roadmap'))
    );

    // Updates Listener
    unsubscribers.push(
      onSnapshot(collection(db, 'updates'), (snapshot) => {
        const remote: SystemUpdate[] = snapshot.docs.map(d => d.data() as SystemUpdate);
        setStoredData('rbi_updates', remote);
        notifyChange();
      }, createSnapshotErrorHandler('updates'))
    );

    // Preset Questions Listener
    unsubscribers.push(
      onSnapshot(collection(db, 'questions'), (snapshot) => {
        const remote: PresetQuestion[] = snapshot.docs.map(d => d.data() as PresetQuestion);
        setStoredData('rbi_questions', remote);
        notifyChange();
      }, createSnapshotErrorHandler('questions'))
    );

    // Drafts Listener
    unsubscribers.push(
      onSnapshot(collection(db, 'drafts'), (snapshot) => {
        const discarded = getStoredData<Record<string, number>>('rbi_discarded_drafts', {});
        const draftsMap: Record<string, Draft> = {};
        snapshot.docs.forEach(d => {
          if (!discarded[d.id]) {
            draftsMap[d.id] = d.data() as Draft;
          }
        });
        setStoredData('rbi_drafts', draftsMap);
        notifyChange();
      }, createSnapshotErrorHandler('drafts'))
    );

    // Precis Passages Listener
    unsubscribers.push(
      onSnapshot(collection(db, 'precis_passages'), (snapshot) => {
        const remotePassages: PrecisPassage[] = snapshot.docs.map(d => d.data() as PrecisPassage);
        setStoredData('rbi_precis_passages', remotePassages);
        notifyChange();
      }, createSnapshotErrorHandler('precis_passages'))
    );

    // Precis Drafts Listener
    unsubscribers.push(
      onSnapshot(collection(db, 'precis_drafts'), (snapshot) => {
        const discarded = getStoredData<Record<string, number>>('rbi_discarded_drafts', {});
        const draftsMap: Record<string, PrecisDraft> = {};
        snapshot.docs.forEach(d => {
          if (!discarded[d.id]) {
            draftsMap[d.id] = d.data() as PrecisDraft;
          }
        });
        setStoredData('rbi_precis_drafts', draftsMap);
        notifyChange();
      }, createSnapshotErrorHandler('precis_drafts'))
    );

    // Test Courses Listener
    unsubscribers.push(
      onSnapshot(collection(db, 'test_courses'), (snapshot) => {
        const remote = snapshot.docs.map(d => d.data());
        setStoredData('rbi_test_courses', remote);
        notifyChange();
      }, createSnapshotErrorHandler('test_courses'))
    );

    // Test Chapters Listener
    unsubscribers.push(
      onSnapshot(collection(db, 'test_chapters'), (snapshot) => {
        const remote = snapshot.docs.map(d => d.data());
        setStoredData('rbi_test_chapters', remote);
        notifyChange();
      }, createSnapshotErrorHandler('test_chapters'))
    );

    // Test Items Listener
    unsubscribers.push(
      onSnapshot(collection(db, 'test_items'), (snapshot) => {
        const remote = snapshot.docs.map(d => d.data());
        setStoredData('rbi_test_items', remote);
        notifyChange();
      }, createSnapshotErrorHandler('test_items'))
    );

    // Test Questions Listener (Real-time Test Series Question Editing)
    unsubscribers.push(
      onSnapshot(collection(db, 'test_questions'), (snapshot) => {
        const remote = snapshot.docs.map(d => d.data());
        setStoredData('rbi_test_questions', remote);
        notifyChange();
      }, createSnapshotErrorHandler('test_questions'))
    );

    // Site Notice Banner Listener
    unsubscribers.push(
      onSnapshot(collection(db, 'site_notice'), (snapshot) => {
        const activeDoc = snapshot.docs.find(d => d.id === 'active_notice');
        if (activeDoc) {
          setStoredData('rbi_cached_site_notice', activeDoc.data());
          notifyChange();
        }
      }, createSnapshotErrorHandler('site_notice'))
    );

    // Appeal Questions Listener
    unsubscribers.push(
      onSnapshot(collection(db, 'appeal_questions'), (snapshot) => {
        const remote = snapshot.docs.map(d => d.data());
        if (remote.length > 0) {
          setStoredData('rbi_appeal_questions', remote);
          notifyChange();
        }
      }, createSnapshotErrorHandler('appeal_questions'))
    );

    // Rank Tiers Listener (Custom Admin Rank / Level Progression)
    unsubscribers.push(
      onSnapshot(collection(db, 'rank_tiers'), (snapshot) => {
        const configDoc = snapshot.docs.find(d => d.id === 'config');
        if (configDoc) {
          const data = configDoc.data();
          if (Array.isArray(data?.tiers) && data.tiers.length > 0) {
            setStoredData('rbi_rank_tiers', normalizeRankTiers(data.tiers));
            notifyChange();
          }
        }
      }, createSnapshotErrorHandler('rank_tiers'))
    );

  } catch (err) {
    console.error('Failed to subscribe to Firestore collections:', err);
  }

  return () => {
    if (debounceTimeout) clearTimeout(debounceTimeout);
    unsubscribers.forEach(unsub => unsub());
  };
}

// Initial Firestore seed populator (runs only once per session, only if collection is empty)
export async function syncFirestoreSeed(): Promise<void> {
  if (isSeeded) return;
  isSeeded = true;
  try {
    const usersSnap = await getDocs(collection(db, 'users'));
    if (usersSnap.empty) {
      await Promise.all(INITIAL_USERS.map(u => setDoc(doc(db, 'users', u.id), u, { merge: true })));
    }
  } catch (err) {
    console.warn('Firestore initial seed sync:', err);
  }
}

// Direct Instant Fetch from Firestore for Instant State Hydration
export async function syncDirectFromFirestore(): Promise<boolean> {
  try {
    const [usersSnap, attemptsSnap, annSnap, roadSnap, updSnap, qSnap, codesSnap, draftsSnap, precisPassagesSnap, precisDraftsSnap, rankTiersSnap] = await Promise.all([
      getDocs(collection(db, 'users')).catch(() => null),
      getDocs(collection(db, 'attempts')).catch(() => null),
      getDocs(collection(db, 'announcements')).catch(() => null),
      getDocs(collection(db, 'roadmap')).catch(() => null),
      getDocs(collection(db, 'updates')).catch(() => null),
      getDocs(collection(db, 'questions')).catch(() => null),
      getDocs(collection(db, 'unlock_codes')).catch(() => null),
      getDocs(collection(db, 'drafts')).catch(() => null),
      getDocs(collection(db, 'precis_passages')).catch(() => null),
      getDocs(collection(db, 'precis_drafts')).catch(() => null),
      getDocs(collection(db, 'rank_tiers')).catch(() => null)
    ]);

    if (usersSnap) {
      const remoteUsers: User[] = usersSnap.docs.map(d => ({ ...(d.data() as User), id: (d.data() as User).id || d.id }));
      if (remoteUsers.length > 0) {
        const merged = mergeUsersWithLocal(remoteUsers, getStoredData<User[]>('rbi_users', []), true);
        setStoredData('rbi_users', merged);
      }
    }

    if (attemptsSnap) {
      const remoteAttempts: Attempt[] = attemptsSnap.docs.map(d => d.data() as Attempt);
      const cleaned = filterAndDeduplicateAttempts(remoteAttempts);
      setStoredData('rbi_attempts', cleaned);
    }

    if (annSnap) {
      const remote: Announcement[] = annSnap.docs.map(d => d.data() as Announcement);
      setStoredData('rbi_announcements', remote);
    }

    if (roadSnap) {
      const remote: RoadmapItem[] = roadSnap.docs.map(d => d.data() as RoadmapItem);
      setStoredData('rbi_roadmap', remote);
    }

    if (updSnap) {
      const remote: SystemUpdate[] = updSnap.docs.map(d => d.data() as SystemUpdate);
      setStoredData('rbi_updates', remote);
    }

    if (qSnap) {
      const remote: PresetQuestion[] = qSnap.docs.map(d => d.data() as PresetQuestion);
      if (remote.length > 0) setStoredData('rbi_questions', remote);
    }

    if (codesSnap) {
      const remote: UnlockCode[] = codesSnap.docs.map(d => d.data() as UnlockCode);
      if (remote.length > 0) setStoredData('rbi_unlock_codes', remote);
    }

    if (draftsSnap) {
      const discarded = getStoredData<Record<string, number>>('rbi_discarded_drafts', {});
      const draftsMap: Record<string, Draft> = {};
      draftsSnap.docs.forEach(d => {
        if (!discarded[d.id]) {
          draftsMap[d.id] = d.data() as Draft;
        }
      });
      setStoredData('rbi_drafts', draftsMap);
    }

    if (precisPassagesSnap) {
      const remotePassages: PrecisPassage[] = precisPassagesSnap.docs.map(d => d.data() as PrecisPassage);
      if (remotePassages.length > 0) setStoredData('rbi_precis_passages', remotePassages);
    }

    if (precisDraftsSnap) {
      const discarded = getStoredData<Record<string, number>>('rbi_discarded_drafts', {});
      const pDraftsMap: Record<string, PrecisDraft> = {};
      precisDraftsSnap.docs.forEach(d => {
        if (!discarded[d.id]) {
          pDraftsMap[d.id] = d.data() as PrecisDraft;
        }
      });
      setStoredData('rbi_precis_drafts', pDraftsMap);
    }

    if (rankTiersSnap && !rankTiersSnap.empty) {
      const remoteTiers = rankTiersSnap.docs
        .map(d => d.data() as any)
        .filter(t => t && typeof t.min === 'number' && typeof t.title === 'string')
        .sort((a, b) => a.min - b.min);
      if (remoteTiers.length > 0) {
        setStoredData('rbi_rank_tiers', remoteTiers);
      }
    }

    return true;
  } catch (err) {
    console.warn('Error syncing directly from Firestore:', err);
    return false;
  }
}

export async function syncWithServer(): Promise<boolean> {
  try {
    const [resUsers, resAttempts, resAnn, resRoadmap, resUpdates, resDrafts, resQuestions, resRankTiers] = await Promise.all([
      authFetch('/api/users').then(r => r.json()).catch(() => null),
      authFetch('/api/attempts').then(r => r.json()).catch(() => null),
      authFetch('/api/announcements').then(r => r.json()).catch(() => null),
      authFetch('/api/roadmap').then(r => r.json()).catch(() => null),
      authFetch('/api/updates').then(r => r.json()).catch(() => null),
      authFetch('/api/drafts').then(r => r.json()).catch(() => null),
      authFetch('/api/questions').then(r => r.json()).catch(() => null),
      authFetch('/api/rank-tiers').then(r => r.json()).catch(() => null)
    ]);

    if (Array.isArray(resUsers) && resUsers.length > 0) {
      const merged = mergeUsersWithLocal(resUsers, getStoredData<User[]>('rbi_users', []), false);
      setStoredData('rbi_users', merged);
    }
    if (Array.isArray(resAttempts)) {
      const cleaned = filterAndDeduplicateAttempts(resAttempts);
      setStoredData('rbi_attempts', cleaned);
    }
    if (Array.isArray(resAnn)) setStoredData('rbi_announcements', resAnn);
    if (Array.isArray(resRoadmap)) setStoredData('rbi_roadmap', resRoadmap);
    if (Array.isArray(resUpdates)) setStoredData('rbi_updates', resUpdates);
    if (Array.isArray(resQuestions)) setStoredData('rbi_questions', resQuestions);
    if (Array.isArray(resRankTiers) && resRankTiers.length > 0) {
      setStoredData('rbi_rank_tiers', normalizeRankTiers(resRankTiers));
    }
    if (resDrafts && typeof resDrafts === 'object') {
      const discarded = getStoredData<Record<string, number>>('rbi_discarded_drafts', {});
      const filtered: Record<string, Draft> = {};
      Object.entries(resDrafts).forEach(([uid, draft]) => {
        if (!discarded[uid]) {
          filtered[uid] = draft as Draft;
        }
      });
      setStoredData('rbi_drafts', filtered);
    }

    if (!isSeeded) {
      syncFirestoreSeed().catch(() => {});
    }

    return true;
  } catch (err) {
    console.error('Failed to sync with central server database:', err);
    return false;
  }
}

export function initializeDatabase(): void {
  const storedUsers = localStorage.getItem('rbi_users');
  if (storedUsers) {
    try {
      const currentUsers = JSON.parse(storedUsers) as User[];
      const filtered = currentUsers.filter(u => 
        u.username !== 'admin' && 
        u.username !== 'candidate' && 
        u.username !== 'rbi_aspirant'
      );
      
      const hasAksofnight = filtered.some(u => u.username === 'aksofnight');
      if (!hasAksofnight) {
        filtered.push({
          id: 'user-admin',
          username: 'aksofnight',
          name: 'System Administrator',
          role: Role.ADMIN,
          isActive: true,
          totalAttempts: 0,
          createdAt: '2026-01-10T10:00:00Z',
        });
      } else {
        for (const u of filtered) {
          if (u.username === 'aksofnight') {
            delete u.passwordHash;
            u.role = Role.ADMIN;
          }
        }
      }

      const hasDemoUser = filtered.some(u => u.username === 'new2026');
      if (!hasDemoUser) {
        filtered.push({
          id: 'user-demo',
          username: 'new2026',
          name: 'Demo Candidate',
          role: Role.STUDENT,
          isActive: true,
          totalAttempts: 0,
          createdAt: '2026-06-30T00:00:00Z'
        });
      } else {
        for (const u of filtered) {
          if (u.username === 'new2026') {
            delete u.passwordHash;
            u.role = Role.STUDENT;
          }
        }
      }

      setStoredData('rbi_users', filtered);
    } catch (e) {
      setStoredData('rbi_users', INITIAL_USERS);
    }
  } else {
    setStoredData('rbi_users', INITIAL_USERS);
  }
  
  if (!localStorage.getItem('rbi_attempts')) {
    setStoredData('rbi_attempts', INITIAL_ATTEMPTS);
  }
  if (!localStorage.getItem('rbi_announcements')) {
    setStoredData('rbi_announcements', INITIAL_ANNOUNCEMENTS);
  }
  if (!localStorage.getItem('rbi_roadmap')) {
    setStoredData('rbi_roadmap', INITIAL_ROADMAP);
  }
  if (!localStorage.getItem('rbi_updates')) {
    setStoredData('rbi_updates', INITIAL_UPDATES);
  }
  if (!localStorage.getItem('rbi_questions')) {
    setStoredData('rbi_questions', ALL_PRESET_QUESTIONS);
  }
  if (!localStorage.getItem('rbi_drafts')) {
    setStoredData('rbi_drafts', {});
  }

}

function mergeUsersWithLocal(incomingUsers: User[], localUsers: User[], isAuthoritativeFullList: boolean): User[] {
  const deletedMap = getStoredData<Record<string, number>>('rbi_deleted_users', {});
  const localById = new Map<string, User>();
  const localByUsername = new Map<string, User>();
  for (const u of localUsers) {
    if (!u || !u.id || deletedMap[u.id]) continue;
    localById.set(u.id, u);
    if (u.username) localByUsername.set(u.username.toLowerCase(), u);
  }

  const resultMap = new Map<string, User>();

  for (const inc of incomingUsers) {
    if (!inc || !inc.id || deletedMap[inc.id]) continue;
    const loc = localById.get(inc.id) || (inc.username ? localByUsername.get(inc.username.toLowerCase()) : undefined);
    if (!loc) {
      resultMap.set(inc.id, inc);
      continue;
    }

    const incTime = Date.parse((inc as any).updatedAt || inc.approvedAt || inc.createdAt || '') || 0;
    const locTime = Date.parse((loc as any).updatedAt || loc.approvedAt || loc.createdAt || '') || 0;

    // Determine whether local record has a newer status change (e.g. recently approved/rejected/toggled)
    const locWasApproved = (loc.status === 'active' && loc.isActive === true && !!loc.approvedAt);
    const incStillPending = (inc.status === 'pending' || (!inc.isActive && inc.status !== 'banned' && inc.status !== 'rejected'));

    const preferLocalStatus = (locTime > incTime) || (locWasApproved && incStillPending);
    const merged: User = preferLocalStatus
      ? {
          ...inc,
          ...loc,
          passwordHash: loc.passwordHash || inc.passwordHash,
          extraEvaluationCredits: Math.max(loc.extraEvaluationCredits || 0, inc.extraEvaluationCredits || 0),
          totalAttempts: Math.max(loc.totalAttempts || 0, inc.totalAttempts || 0)
        }
      : {
          ...loc,
          ...inc,
          passwordHash: inc.passwordHash || loc.passwordHash,
          approvedAt: inc.approvedAt || loc.approvedAt,
          approvedBy: inc.approvedBy || loc.approvedBy
        };

    resultMap.set(merged.id, merged);
  }

  // If incoming list is from server /api/users (which might be partial before hydration) or if local has recently updated users, keep them
  if (!isAuthoritativeFullList) {
    for (const loc of localUsers) {
      if (loc && loc.id && !deletedMap[loc.id] && !resultMap.has(loc.id)) {
        resultMap.set(loc.id, loc);
      }
    }
  } else {
    // Even on full list from Firestore, preserve any local user modified in the last 30 seconds whose write may still be in flight
    const now = Date.now();
    for (const loc of localUsers) {
      if (!loc || !loc.id || deletedMap[loc.id] || resultMap.has(loc.id)) continue;
      const locTime = Date.parse((loc as any).updatedAt || loc.approvedAt || loc.createdAt || '') || 0;
      if (now - locTime < 30000) {
        resultMap.set(loc.id, loc);
      }
    }
  }

  return Array.from(resultMap.values());
}

export function getUsers(): User[] {
  return getStoredData<User[]>('rbi_users', INITIAL_USERS);
}

export function saveUsers(users: User[]): void {
  const previous = getStoredData<User[]>('rbi_users', []);
  const prevMap = new Map<string, User>(previous.map(u => [u.id, u]));
  const incomingIds = new Set(users.map(u => u.id));
  const removed = previous.filter(u => !incomingIds.has(u.id));

  setStoredData('rbi_users', users);
  
  // Real-time Firestore deletion of removed users
  if (removed.length > 0) {
    const deletedMap = getStoredData<Record<string, number>>('rbi_deleted_users', {});
    removed.forEach(u => {
      deletedMap[u.id] = Date.now();
      deleteDoc(doc(db, 'users', u.id)).catch(err => console.warn('Firestore user deleteDoc:', err));
      authFetch(`/api/users/${u.id}`, { method: 'DELETE' }).catch(() => {});
    });
    setStoredData('rbi_deleted_users', deletedMap);
  }

  // Real-time Firestore sync ONLY for added or modified users (prevents flooding Firestore write queue)
  const changedUsers = users.filter(u => {
    const prev = prevMap.get(u.id);
    if (!prev) return true;
    return JSON.stringify(cleanForFirestore(prev)) !== JSON.stringify(cleanForFirestore(u));
  });

  changedUsers.forEach(u => {
    setDoc(doc(db, 'users', u.id), cleanForFirestore(u), { merge: true }).catch(err => console.warn('Firestore user doc sync:', err));
  });

  if (changedUsers.length > 0) {
    authFetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changedUsers)
    }).catch(err => console.error('Error saving users to server:', err));
  }
}

// User Registration by Candidate
export async function registerCandidateUser(name: string, username: string, password: string): Promise<{ success: boolean; error?: string; user?: User }> {
  const cleanName = name.trim();
  const cleanUsername = username.trim().toLowerCase();
  const cleanPassword = password.trim();

  if (!cleanName || cleanName.length < 2) {
    return { success: false, error: 'Full name must be at least 2 characters.' };
  }
  if (!cleanUsername || cleanUsername.length < 3) {
    return { success: false, error: 'Username must be at least 3 characters.' };
  }
  if (!cleanPassword || cleanPassword.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters / digits.' };
  }

  try {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: cleanName, username: cleanUsername, password: cleanPassword })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return { success: false, error: data?.error || 'Registration failed. Please verify your details.' };
    }
    const nowIso = new Date().toISOString();
    const createdUser: User = {
      ...(data?.user || {
        id: `user-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        username: cleanUsername,
        name: cleanName,
        role: Role.STUDENT,
        isActive: false,
        status: 'pending',
        totalAttempts: 0,
        createdAt: nowIso,
        extraEvaluationCredits: 0
      }),
      passwordHash: cleanPassword,
      updatedAt: nowIso
    } as User;
    const existingUsers = getUsers();
    if (!existingUsers.some(u => u.id === createdUser.id || u.username.toLowerCase() === cleanUsername)) {
      setStoredData('rbi_users', [...existingUsers, createdUser]);
    }
    try {
      await setDoc(doc(db, 'users', createdUser.id), cleanForFirestore(createdUser), { merge: true });
    } catch (e) {
      console.warn('Firestore direct register push:', e);
    }
    return { success: true, user: createdUser };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error during registration.' };
  }
}

// Admin approves candidate user (atomic single-document Firestore + Server endpoint update)
export async function approveCandidateUser(userId: string, adminUsername: string = 'aksofnight'): Promise<User[]> {
  const nowIso = new Date().toISOString();
  const users = getUsers();
  let targetUser: User | undefined;
  const updated = users.map(u => {
    if (u.id === userId) {
      targetUser = {
        ...u,
        isActive: true,
        status: 'active' as const,
        approvedAt: nowIso,
        approvedBy: adminUsername,
        updatedAt: nowIso
      } as User;
      return targetUser;
    }
    return u;
  });

  setStoredData('rbi_users', updated);

  const approvalPayload = {
    ...(targetUser ? cleanForFirestore(targetUser) : {}),
    id: userId,
    isActive: true,
    status: 'active',
    approvedAt: nowIso,
    approvedBy: adminUsername,
    updatedAt: nowIso
  };

  await Promise.all([
    setDoc(doc(db, 'users', userId), approvalPayload, { merge: true }).catch(e => {
      console.warn('Firestore direct approve write:', e);
    }),
    authFetch(`/api/users/${encodeURIComponent(userId)}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approvedBy: adminUsername, user: targetUser })
    }).catch(e => {
      console.warn('Server direct approve write:', e);
    })
  ]);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('rbi_database_updated'));
  }

  return updated;
}

// Admin rejects candidate user (atomic single-document Firestore + Server endpoint update)
export async function rejectCandidateUser(userId: string): Promise<User[]> {
  const nowIso = new Date().toISOString();
  const users = getUsers();
  let targetUser: User | undefined;
  const updated = users.map(u => {
    if (u.id === userId) {
      targetUser = {
        ...u,
        isActive: false,
        status: 'rejected' as const,
        updatedAt: nowIso
      } as User;
      return targetUser;
    }
    return u;
  });

  setStoredData('rbi_users', updated);

  await Promise.all([
    setDoc(doc(db, 'users', userId), {
      ...(targetUser ? cleanForFirestore(targetUser) : {}),
      id: userId,
      isActive: false,
      status: 'rejected',
      updatedAt: nowIso
    }, { merge: true }).catch(e => {
      console.warn('Firestore direct reject write:', e);
    }),
    authFetch(`/api/users/${encodeURIComponent(userId)}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }).catch(e => {
      console.warn('Server direct reject write:', e);
    })
  ]);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('rbi_database_updated'));
  }

  return updated;
}

// Direct Firestore Deletion Functions for Zero-Latency Admin Control
export async function deleteUserInFirestore(userId: string): Promise<User[]> {
  const deletedMap = getStoredData<Record<string, number>>('rbi_deleted_users', {});
  deletedMap[userId] = Date.now();
  setStoredData('rbi_deleted_users', deletedMap);

  const users = getUsers().filter(u => u.id !== userId);
  setStoredData('rbi_users', users);
  await Promise.all([
    deleteDoc(doc(db, 'users', userId)).catch(e => console.warn('Firestore deleteDoc user:', e)),
    deleteDoc(doc(db, 'drafts', userId)).catch(() => {}),
    authFetch(`/api/users/${encodeURIComponent(userId)}`, { method: 'DELETE' }).catch(() => {})
  ]);
  return users;
}

export async function deleteAttemptInFirestore(attemptId: string): Promise<void> {
  const attempts = getAttempts().filter(a => a.id !== attemptId);
  setStoredData('rbi_attempts', attempts);
  try {
    await deleteDoc(doc(db, 'attempts', attemptId));
  } catch (e) {
    console.warn('Firestore deleteDoc attempt:', e);
  }
  authFetch(`/api/attempts/${attemptId}`, { method: 'DELETE' }).catch(() => {});
  authFetch('/api/attempts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(attempts)
  }).catch(() => {});
}

export async function deleteUnlockCodeInFirestore(codeId: string): Promise<void> {
  const codes = getUnlockCodes().filter(c => c.id !== codeId);
  setStoredData('rbi_unlock_codes', codes);
  try {
    await deleteDoc(doc(db, 'unlock_codes', codeId));
  } catch (e) {
    console.warn('Firestore deleteDoc unlock code:', e);
  }
  authFetch(`/api/unlock-codes/${codeId}`, { method: 'DELETE' }).catch(() => {});
}

export async function deleteQuestionInFirestore(questId: string): Promise<void> {
  const questions = getPresetQuestions().filter(q => q.id !== questId);
  setStoredData('rbi_questions', questions);
  try {
    await deleteDoc(doc(db, 'questions', questId));
  } catch (e) {
    console.warn('Firestore deleteDoc question:', e);
  }
  authFetch(`/api/questions/${questId}`, { method: 'DELETE' }).catch(() => {});
}

export async function deleteAnnouncementInFirestore(annId: string): Promise<void> {
  const announcements = getAnnouncements().filter(a => a.id !== annId);
  setStoredData('rbi_announcements', announcements);
  try {
    await deleteDoc(doc(db, 'announcements', annId));
  } catch (e) {
    console.warn('Firestore deleteDoc announcement:', e);
  }
  authFetch(`/api/announcements/${annId}`, { method: 'DELETE' }).catch(() => {});
}

export async function deleteRoadmapInFirestore(roadId: string): Promise<void> {
  const roadmap = getRoadmap().filter(r => r.id !== roadId);
  setStoredData('rbi_roadmap', roadmap);
  try {
    await deleteDoc(doc(db, 'roadmap', roadId));
  } catch (e) {
    console.warn('Firestore deleteDoc roadmap:', e);
  }
  authFetch(`/api/roadmap/${roadId}`, { method: 'DELETE' }).catch(() => {});
}

export async function deleteUpdateInFirestore(updateId: string): Promise<void> {
  const updates = getUpdates().filter(u => u.id !== updateId);
  setStoredData('rbi_updates', updates);
  try {
    await deleteDoc(doc(db, 'updates', updateId));
  } catch (e) {
    console.warn('Firestore deleteDoc update:', e);
  }
  authFetch(`/api/updates/${updateId}`, { method: 'DELETE' }).catch(() => {});
}

export async function deletePrecisPassageInFirestore(passageId: string): Promise<void> {
  const passages = getPrecisPassages().filter(p => p.id !== passageId);
  setStoredData('rbi_precis_passages', passages);
  try {
    await deleteDoc(doc(db, 'precis_passages', passageId));
  } catch (e) {
    console.warn('Firestore deleteDoc precis passage:', e);
  }
  authFetch(`/api/precis-passages/${passageId}`, { method: 'DELETE' }).catch(() => {});
}

export function getAttempts(): Attempt[] {
  const raw = getStoredData<Attempt[]>('rbi_attempts', []);
  return filterAndDeduplicateAttempts(raw);
}

export function saveAttempts(attempts: Attempt[]): void {
  const previous = getStoredData<Attempt[]>('rbi_attempts', []);
  const cleaned = filterAndDeduplicateAttempts(attempts);
  const incomingIds = new Set(cleaned.map(a => a.id));
  const removed = previous.filter(a => !incomingIds.has(a.id));

  setStoredData('rbi_attempts', cleaned);

  // Real-time Firestore deletion of removed attempts
  removed.forEach(a => {
    deleteDoc(doc(db, 'attempts', a.id)).catch(err => console.warn('Firestore attempt deleteDoc:', err));
    authFetch(`/api/attempts/${a.id}`, { method: 'DELETE' }).catch(() => {});
  });

  // Real-time Firestore sync of surviving attempts
  cleaned.forEach(a => {
    setDoc(doc(db, 'attempts', a.id), cleanForFirestore(a), { merge: true }).catch(err => console.warn('Firestore attempt doc sync:', err));
  });

  authFetch('/api/attempts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cleaned)
  }).catch(err => console.error('Error saving attempts to server:', err));
}

export function getAnnouncements(): Announcement[] {
  return getStoredData<Announcement[]>('rbi_announcements', INITIAL_ANNOUNCEMENTS);
}

export function saveAnnouncements(announcements: Announcement[]): void {
  const previous = getStoredData<Announcement[]>('rbi_announcements', []);
  const incomingIds = new Set(announcements.map(a => a.id));
  const removed = previous.filter(a => !incomingIds.has(a.id));

  setStoredData('rbi_announcements', announcements);

  // Real-time Firestore deletion of removed announcements
  removed.forEach(a => {
    deleteDoc(doc(db, 'announcements', a.id)).catch(err => console.warn('Firestore ann deleteDoc:', err));
    authFetch(`/api/announcements/${a.id}`, { method: 'DELETE' }).catch(() => {});
  });

  // Real-time Firestore sync of surviving announcements
  announcements.forEach(a => {
    setDoc(doc(db, 'announcements', a.id), cleanForFirestore(a), { merge: true }).catch(err => console.warn('Firestore ann doc sync:', err));
  });

  authFetch('/api/announcements', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(announcements)
  }).catch(err => console.error('Error saving announcements to server:', err));
}

export function getRoadmap(): RoadmapItem[] {
  return getStoredData<RoadmapItem[]>('rbi_roadmap', INITIAL_ROADMAP);
}

export function saveRoadmap(items: RoadmapItem[]): void {
  const previous = getStoredData<RoadmapItem[]>('rbi_roadmap', []);
  const incomingIds = new Set(items.map(r => r.id));
  const removed = previous.filter(r => !incomingIds.has(r.id));

  setStoredData('rbi_roadmap', items);

  removed.forEach(r => {
    deleteDoc(doc(db, 'roadmap', r.id)).catch(err => console.warn('Firestore roadmap deleteDoc:', err));
    authFetch(`/api/roadmap/${r.id}`, { method: 'DELETE' }).catch(() => {});
  });

  items.forEach(r => {
    setDoc(doc(db, 'roadmap', r.id), cleanForFirestore(r), { merge: true }).catch(err => console.warn('Firestore roadmap doc sync:', err));
  });

  authFetch('/api/roadmap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(items)
  }).catch(err => console.error('Error saving roadmap to server:', err));
}

export function getUpdates(): SystemUpdate[] {
  return getStoredData<SystemUpdate[]>('rbi_updates', INITIAL_UPDATES);
}

export function saveUpdates(updates: SystemUpdate[]): void {
  const previous = getStoredData<SystemUpdate[]>('rbi_updates', []);
  const incomingIds = new Set(updates.map(u => u.id));
  const removed = previous.filter(u => !incomingIds.has(u.id));

  setStoredData('rbi_updates', updates);

  removed.forEach(u => {
    deleteDoc(doc(db, 'updates', u.id)).catch(err => console.warn('Firestore update deleteDoc:', err));
    authFetch(`/api/updates/${u.id}`, { method: 'DELETE' }).catch(() => {});
  });

  updates.forEach(u => {
    setDoc(doc(db, 'updates', u.id), cleanForFirestore(u), { merge: true }).catch(err => console.warn('Firestore update doc sync:', err));
  });

  authFetch('/api/updates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates)
  }).catch(err => console.error('Error saving updates to server:', err));
}

export interface Draft {
  question: string;
  marks: 10 | 15;
  answer: string;
  elapsedSeconds: number;
  tag: string;
  candidateName?: string;
}

export function getDrafts(): Record<string, Draft> {
  return getStoredData<Record<string, Draft>>('rbi_drafts', {});
}

export function saveDrafts(drafts: Record<string, Draft>): void {
  const discarded = getStoredData<Record<string, number>>('rbi_discarded_drafts', {});
  let modifiedDiscarded = false;
  Object.keys(drafts).forEach(uid => {
    if (discarded[uid]) {
      delete discarded[uid];
      modifiedDiscarded = true;
    }
  });
  if (modifiedDiscarded) {
    setStoredData('rbi_discarded_drafts', discarded);
  }

  setStoredData('rbi_drafts', drafts);

  Object.entries(drafts).forEach(([userId, draft]) => {
    setDoc(doc(db, 'drafts', userId), cleanForFirestore(draft), { merge: true }).catch(err => console.warn('Firestore draft doc sync:', err));
  });

  authFetch('/api/drafts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(drafts)
  }).catch(err => console.error('Error saving drafts to server:', err));
}

export function getPresetQuestions(): PresetQuestion[] {
  return getStoredData<PresetQuestion[]>('rbi_questions', INITIAL_PRESET_QUESTIONS);
}

export function savePresetQuestions(questions: PresetQuestion[]): void {
  const previous = getStoredData<PresetQuestion[]>('rbi_questions', []);
  const incomingIds = new Set(questions.map(q => q.id));
  const removed = previous.filter(q => !incomingIds.has(q.id));

  setStoredData('rbi_questions', questions);

  removed.forEach(q => {
    deleteDoc(doc(db, 'questions', q.id)).catch(err => console.warn('Firestore question deleteDoc:', err));
    authFetch(`/api/questions/${q.id}`, { method: 'DELETE' }).catch(() => {});
  });

  questions.forEach(q => {
    setDoc(doc(db, 'questions', q.id), cleanForFirestore(q), { merge: true }).catch(err => console.warn('Firestore question doc sync:', err));
  });

  authFetch('/api/questions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(questions)
  }).catch(err => console.error('Error saving preset questions to server:', err));
}

export function getUnlockCodes(): UnlockCode[] {
  return getStoredData<UnlockCode[]>('rbi_unlock_codes', INITIAL_UNLOCK_CODES);
}

export function saveUnlockCodes(codes: UnlockCode[]): void {
  const previous = getStoredData<UnlockCode[]>('rbi_unlock_codes', []);
  const incomingIds = new Set(codes.map(c => c.id));
  const removed = previous.filter(c => !incomingIds.has(c.id));

  setStoredData('rbi_unlock_codes', codes);

  removed.forEach(c => {
    deleteDoc(doc(db, 'unlock_codes', c.id)).catch(err => console.warn('Firestore unlock code deleteDoc:', err));
    authFetch(`/api/unlock-codes/${c.id}`, { method: 'DELETE' }).catch(() => {});
  });

  codes.forEach(c => {
    setDoc(doc(db, 'unlock_codes', c.id), cleanForFirestore(c), { merge: true }).catch(err => console.warn('Firestore unlock code doc sync:', err));
  });

  authFetch('/api/unlock-codes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(codes)
  }).catch(err => console.error('Error saving unlock codes to server:', err));
}

export function canUserEvaluateAI(user: User, attempts: Attempt[]): {
  allowed: boolean;
  evaluationsIn24h: number;
  lastEvaluatedAt: string | null;
  hoursRemaining: number;
  minutesRemaining: number;
  hasBonusCredits: boolean;
  bonusCredits: number;
} {
  if (user.role === Role.ADMIN) {
    return {
      allowed: true,
      evaluationsIn24h: 0,
      lastEvaluatedAt: null,
      hoursRemaining: 0,
      minutesRemaining: 0,
      hasBonusCredits: true,
      bonusCredits: 999
    };
  }

  const bonusCredits = user.extraEvaluationCredits || 0;
  if (bonusCredits > 0) {
    return {
      allowed: true,
      evaluationsIn24h: 0,
      lastEvaluatedAt: user.lastEvaluationAt || null,
      hoursRemaining: 0,
      minutesRemaining: 0,
      hasBonusCredits: true,
      bonusCredits
    };
  }

  const now = Date.now();
  const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

  const userEvaluationsIn24h = attempts.filter(att => {
    if (att.userId !== user.id || !att.evaluation || !att.evaluation.evaluatedAt) return false;
    const evalTime = new Date(att.evaluation.evaluatedAt).getTime();
    return (now - evalTime) < TWENTY_FOUR_HOURS_MS;
  });

  userEvaluationsIn24h.sort((a, b) => {
    const tA = new Date(a.evaluation!.evaluatedAt).getTime();
    const tB = new Date(b.evaluation!.evaluatedAt).getTime();
    return tB - tA;
  });

  if (userEvaluationsIn24h.length >= 1) {
    const latestEvalTime = new Date(userEvaluationsIn24h[0].evaluation!.evaluatedAt).getTime();
    const msElapsed = now - latestEvalTime;
    const msRemaining = Math.max(0, TWENTY_FOUR_HOURS_MS - msElapsed);
    const hoursRemaining = Math.floor(msRemaining / (1000 * 60 * 60));
    const minutesRemaining = Math.ceil((msRemaining % (1000 * 60 * 60)) / (1000 * 60));

    return {
      allowed: false,
      evaluationsIn24h: userEvaluationsIn24h.length,
      lastEvaluatedAt: userEvaluationsIn24h[0].evaluation!.evaluatedAt,
      hoursRemaining,
      minutesRemaining,
      hasBonusCredits: false,
      bonusCredits: 0
    };
  }

  return {
    allowed: true,
    evaluationsIn24h: 0,
    lastEvaluatedAt: null,
    hoursRemaining: 0,
    minutesRemaining: 0,
    hasBonusCredits: false,
    bonusCredits: 0
  };
}

export interface PrecisDraft {
  passageText: string;
  passageTitle?: string;
  passageSource?: 'custom' | 'library';
  passageId?: string;
  targetWords: number;
  minAllowedWords: number;
  maxAllowedWords: number;
  answer: string;
  elapsedSeconds: number;
  candidateName?: string;
}

export function getPrecisPassages(): PrecisPassage[] {
  return getStoredData<PrecisPassage[]>('rbi_precis_passages', INITIAL_PRESET_PASSAGES);
}

export function savePrecisPassages(passages: PrecisPassage[]): void {
  const previous = getStoredData<PrecisPassage[]>('rbi_precis_passages', []);
  const incomingIds = new Set(passages.map(p => p.id));
  const removed = previous.filter(p => !incomingIds.has(p.id));

  setStoredData('rbi_precis_passages', passages);

  removed.forEach(p => {
    deleteDoc(doc(db, 'precis_passages', p.id)).catch(err => console.warn('Firestore precis passage deleteDoc:', err));
    authFetch(`/api/precis-passages/${p.id}`, { method: 'DELETE' }).catch(() => {});
  });

  passages.forEach(p => {
    setDoc(doc(db, 'precis_passages', p.id), cleanForFirestore(p), { merge: true }).catch(err => console.warn('Firestore precis passage doc sync:', err));
  });

  authFetch('/api/precis-passages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(passages)
  }).catch(err => console.error('Error saving precis passages to server:', err));
}

export function getPrecisDrafts(): Record<string, PrecisDraft> {
  return getStoredData<Record<string, PrecisDraft>>('rbi_precis_drafts', {});
}

export function savePrecisDrafts(drafts: Record<string, PrecisDraft>): void {
  const discarded = getStoredData<Record<string, number>>('rbi_discarded_drafts', {});
  let modifiedDiscarded = false;
  Object.keys(drafts).forEach(uid => {
    if (discarded[uid]) {
      delete discarded[uid];
      modifiedDiscarded = true;
    }
  });
  if (modifiedDiscarded) {
    setStoredData('rbi_discarded_drafts', discarded);
  }

  setStoredData('rbi_precis_drafts', drafts);

  Object.entries(drafts).forEach(([userId, draft]) => {
    setDoc(doc(db, 'precis_drafts', userId), cleanForFirestore(draft), { merge: true }).catch(err => console.warn('Firestore precis draft doc sync:', err));
  });

  authFetch('/api/precis-drafts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(drafts)
  }).catch(err => console.error('Error saving precis drafts to server:', err));
}

export async function discardDraft(userId: string): Promise<void> {
  if (!userId) return;

  // 1. Delete local drafts
  const drafts = getDrafts();
  delete drafts[userId];
  setStoredData('rbi_drafts', drafts);

  const precisDrafts = getPrecisDrafts();
  delete precisDrafts[userId];
  setStoredData('rbi_precis_drafts', precisDrafts);

  // 2. Persistent tombstone map so incoming network packets don't restore it
  const discarded = getStoredData<Record<string, number>>('rbi_discarded_drafts', {});
  discarded[userId] = Date.now();
  setStoredData('rbi_discarded_drafts', discarded);

  // 3. Clear active exam session snapshot from localStorage
  try {
    localStorage.removeItem('rbi_gradeb_active_exam');
  } catch {}

  // 4. Firestore deletion
  try {
    await deleteDoc(doc(db, 'drafts', userId));
    await deleteDoc(doc(db, 'precis_drafts', userId));
  } catch (e) {
    console.warn('Firestore discard draft error:', e);
  }

  // 5. Server endpoints deletion
  authFetch(`/api/drafts/${userId}`, { method: 'DELETE' }).catch(() => {});
  authFetch('/api/drafts/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId })
  }).catch(() => {});
}

let adminTokenRefreshPromise: Promise<string | null> | null = null;

async function refreshAdminSessionToken(): Promise<string | null> {
  if (adminTokenRefreshPromise) return adminTokenRefreshPromise;
  adminTokenRefreshPromise = (async () => {
    try {
      const sessionUser = getSessionUser();
      if (!sessionUser) return null;
      const storedUsers = getStoredData<User[]>('rbi_users', []);
      const match = storedUsers.find(u => u.id === sessionUser.id || u.username.toLowerCase() === sessionUser.username.toLowerCase());
      const password = match?.passwordHash || '';
      if (!password) return null;

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: sessionUser.username, password })
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      if (data?.token) {
        localStorage.setItem('rbi_auth_token', data.token);
        return data.token as string;
      }
      return null;
    } catch {
      return null;
    } finally {
      adminTokenRefreshPromise = null;
    }
  })();
  return adminTokenRefreshPromise;
}

export async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  let token = localStorage.getItem('rbi_auth_token') || sessionStorage.getItem('rbi_auth_token') || '';
  if (!token && getSessionUser()) {
    token = (await refreshAdminSessionToken()) || '';
  }
  const headers = new Headers(options.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401 && getSessionUser()) {
    const freshToken = await refreshAdminSessionToken();
    if (freshToken) {
      const retryHeaders = new Headers(options.headers || {});
      retryHeaders.set('Authorization', `Bearer ${freshToken}`);
      return fetch(url, { ...options, headers: retryHeaders });
    }
  }
  return res;
}

export async function loginWithServer(username: string, password: string): Promise<{ success: boolean; user?: User; token?: string; error?: string }> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || 'Invalid credentials. Please verify your credentials and retry.' };
    }
    if (data.token) {
      localStorage.setItem('rbi_auth_token', data.token);
    }
    if (data.user) {
      setSessionUser(data.user);
      const existingUsers = getStoredData<User[]>('rbi_users', []);
      const idx = existingUsers.findIndex(u => u.id === data.user.id || u.username?.toLowerCase() === data.user.username?.toLowerCase());
      if (idx >= 0) {
        existingUsers[idx] = { ...existingUsers[idx], ...data.user };
        setStoredData('rbi_users', existingUsers);
      } else {
        setStoredData('rbi_users', [...existingUsers, data.user]);
      }
    }
    return { success: true, user: data.user, token: data.token };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error during authentication' };
  }
}

export function getRankTiers(): RankTierConfig[] {
  return getStoredRankTiers();
}

export function saveRankTiers(tiers: RankTierConfig[]): RankTierConfig[] {
  const normalized = normalizeRankTiers(tiers.length > 0 ? tiers : DEFAULT_RANK_TIERS);
  setStoredData('rbi_rank_tiers', normalized);

  try {
    setDoc(doc(db, 'rank_tiers', 'config'), {
      tiers: normalized,
      updatedAt: new Date().toISOString()
    });
  } catch (e) {
    console.warn('Firestore save rank_tiers error:', e);
  }

  authFetch('/api/rank-tiers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(normalized)
  }).catch(() => {});

  window.dispatchEvent(new CustomEvent('rbi_database_updated'));
  return normalized;
}


