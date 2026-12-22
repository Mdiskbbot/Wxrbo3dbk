/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Play, 
  History, 
  BarChart3, 
  Megaphone, 
  User, 
  Trash2, 
  Download, 
  Search, 
  Filter, 
  BookOpen, 
  Award, 
  Flame, 
  Clock, 
  AlertTriangle, 
  RotateCcw,
  CheckCircle2,
  FileSpreadsheet,
  Sparkles,
  Key,
  Lock,
  FileText,
  Copy,
  Check,
  X,
  XCircle,
  Send,
  HelpCircle,
  Info,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Shuffle,
  ChevronRight,
  Menu,
  LogOut,
  Heart,
  Star,
  Layers,
  Edit3
} from 'lucide-react';
import { Attempt, Announcement, User as UserType, PresetQuestion, PrecisPassage, ActivityStatusResponse, AppealQuestion, UnblockAppeal } from '../types';
import { generateAttemptPDF } from '../utils/pdfGenerator';
import { generateAttemptDOCX } from '../utils/docxGenerator';
import AnalyticsView from './AnalyticsView';
import BrandLogo from './BrandLogo';
import LegalPoliciesModal from './LegalPoliciesModal';
import PrecisSetupPanel from './PrecisSetupPanel';
import PrecisEvaluationModal from './PrecisEvaluationModal';
import ImportantNoticePopup from './ImportantNoticePopup';
import LastLoginTracker from './LastLoginTracker';
import InkyMascot, { InkyMood } from './InkyMascot';
import DoodleDecor from './DoodleDecor';
import JourneyPath from './JourneyPath';
import QuestsCard from './QuestsCard';
import RankCard from './RankCard';
import StudentTestSeries from './test-series/StudentTestSeries';
import AiEvaluationUserTab from './AiEvaluationUserTab';
import PresetQuestionBankFilter from './PresetQuestionBankFilter';
import PeerGroupPopup from './PeerGroupPopup';
import StudyDeskPlannerPanel, { StudyDeskStepper, StudyDeskOptionSummary } from './StudyDeskPlanner';
import '../styles/studyDesk.css';
import { 
  getRankInfo, 
  getStoredRankTiers,
  RankTierConfig,
  getWeekJourneyData, 
  getDailyQuests, 
  getInkyQuote, 
  QuestItem 
} from '../utils/journeyProgress';

export const USE_STUDY_DESK_UI = true;

interface DashboardViewProps {
  currentUser: UserType;
  onLogout: () => void;
  onStartPractice: (question: string, marks: 10 | 15, tag: string, options?: { isFreeStyle?: boolean; isFreeWords?: boolean }) => void;
  onStartPrecisPractice?: (config: {
    question: string;
    marks: number;
    tag: string;
    isPrecis: true;
    passageText: string;
    passageTitle: string;
    passageSource: 'custom' | 'library';
    precisTargetWords: number;
    precisMinWords: number;
    precisMaxWords: number;
    durationMinutes: number;
  }) => void;
  attempts: Attempt[];
  onDeleteAttempt: (id: string) => void;
  announcements: Announcement[];
  presetQuestions?: PresetQuestion[];
  precisPassages?: PrecisPassage[];
  onNavigateToRoadmap: () => void;
  activeDraft: { question: string; marks: 10 | 15; answer: string; elapsedSeconds: number; tag: string } | null;
  onResumeDraft: () => void;
  onDiscardDraft: () => void;
  onLaunchMCQ?: (testData: any) => void;
  onLaunchDescriptive?: (context: any, prompt: string, marks: 10 | 15, tag: string) => void;
  onGuestRenamed?: (user: UserType) => void;
}

const PRESET_QUESTIONS: PresetQuestion[] = [];

interface SyllabusTopic {
  id: string;
  category: 'ESI' | 'FM';
  name: string;
  description: string;
  keywords: string[];
}

const SYLLABUS_TOPICS: SyllabusTopic[] = [
  {
    id: 'esi-1',
    category: 'ESI',
    name: 'Growth & Development',
    description: 'National Income, poverty alleviation, GDP/GNI metrics, per capita income, and employment trends in India.',
    keywords: ['growth', 'poverty', 'development', 'unemployment', 'employment', 'national income', 'gdp', 'income', 'gni']
  },
  {
    id: 'esi-2',
    category: 'ESI',
    name: 'Economic Reforms in India',
    description: 'Industrial and financial policy reforms, privatization, liberalization, disinvestment, and public sector reforms.',
    keywords: ['reform', 'privatization', 'liberalization', 'disinvestment', 'industrial policy', 'reforms', 'public sector']
  },
  {
    id: 'esi-3',
    category: 'ESI',
    name: 'Globalization & Balance of Payments',
    description: 'Foreign trade policy, current account deficit, export-import, BOP stability, global supply chain disruptions.',
    keywords: ['globalization', 'trade', 'current account', 'bop', 'export', 'import', 'supply chain', 'deficit', 'balance of payments', 'foreign trade']
  },
  {
    id: 'esi-4',
    category: 'ESI',
    name: 'Social Structure & Demographics',
    description: 'Demographic trends, urbanization, multiculturalism, migration patterns, and gender equity issues.',
    keywords: ['demographic', 'urbanization', 'migration', 'gender', 'multiculturalism', 'population', 'demography']
  },
  {
    id: 'esi-5',
    category: 'ESI',
    name: 'Social Sector & Welfare Schemes',
    description: 'Social development programs, health, education, government social security initiatives, and subsidies.',
    keywords: ['health', 'education', 'scheme', 'welfare', 'social justice', 'pension', 'subsidy', 'subsidies', 'schemes']
  },
  {
    id: 'esi-6',
    category: 'ESI',
    name: 'Sustainable Development & Agriculture',
    description: 'Climate change adaptation, environmental policy, sustainable agriculture, and rural development challenges.',
    keywords: ['climate', 'sustainable', 'agriculture', 'environment', 'adaptation', 'rural', 'farmer', 'crop']
  },
  {
    id: 'fm-1',
    category: 'FM',
    name: 'Financial System & Regulators',
    description: 'Regulatory role of RBI, SEBI, IRDA, and refinancing bodies like SIDBI, NABARD, and NHB.',
    keywords: ['rbi', 'sebi', 'irda', 'regulator', 'refinance', 'sidbi', 'nabard', 'commercial bank', 'banks', 'financial system']
  },
  {
    id: 'fm-2',
    category: 'FM',
    name: 'Financial Markets',
    description: 'Operations in money, equity, forex, and debt markets, plus primary vs secondary market functioning.',
    keywords: ['money market', 'equity', 'debt market', 'forex', 'primary market', 'stock market', 'bond', 'securities']
  },
  {
    id: 'fm-3',
    category: 'FM',
    name: 'Fiscal Policy & Union Budget',
    description: 'Union Budget structural items, fiscal policy, tax devolution ratios, and Finance Commission directives.',
    keywords: ['budget', 'fiscal', 'finance commission', 'devolution', 'tax', 'taxes', 'government debt', 'deficit financing']
  },
  {
    id: 'fm-4',
    category: 'FM',
    name: 'Monetary Policy & Central Banking',
    description: 'Monetary policy instruments, liquidity tools, and transmission of policy rates through banking channels.',
    keywords: ['monetary policy', 'transmission', 'liquidity', 'interest rate', 'repo', 'interest rates', 'inflation targeting']
  },
  {
    id: 'fm-5',
    category: 'FM',
    name: 'Digital Finance & FinTech',
    description: 'Central Bank Digital Currencies (CBDCs), digital payments ecosystem, blockchain applications, and UPI.',
    keywords: ['cbdc', 'digital currency', 'fintech', 'blockchain', 'upi', 'tokenization', 'digital payment']
  },
  {
    id: 'fm-6',
    category: 'FM',
    name: 'Corporate Governance & Ethics',
    description: 'Role of board, minority shareholder protections, workplace ethics, and corporate values.',
    keywords: ['corporate governance', 'minority shareholder', 'board', 'ethics', 'whistleblowing', 'values', 'governance', 'board of directors']
  },
  {
    id: 'fm-7',
    category: 'FM',
    name: 'Insolvency & Bankruptcy Code',
    description: 'Core recovery pillars of IBC 2016, resolution of distressed corporate entities, and handling of NPAs.',
    keywords: ['ibc', 'insolvency', 'bankruptcy', 'npa', 'stressed asset', 'stressed assets', 'liquidation']
  },
  {
    id: 'fm-8',
    category: 'FM',
    name: 'Management Foundations & HRD',
    description: 'Motivation models, leadership styles, communication streams, conflict resolution, and HR development.',
    keywords: ['leadership', 'motivation', 'communication', 'organisational behaviour', 'hrd', 'conflict management', 'motivational']
  }
];

export default function DashboardView({
  currentUser,
  onLogout,
  onStartPractice,
  onStartPrecisPractice,
  attempts,
  onDeleteAttempt,
  announcements,
  presetQuestions = PRESET_QUESTIONS,
  precisPassages = [],
  onNavigateToRoadmap,
  activeDraft,
  onResumeDraft,
  onDiscardDraft,
  onLaunchMCQ,
  onLaunchDescriptive,
  onGuestRenamed
}: DashboardViewProps) {
  
  const [isAiEvalAllowed, setIsAiEvalAllowed] = useState(false);

  useEffect(() => {
    let isMounted = true;
    fetch('/api/ai-eval/my-access')
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (isMounted && data?.allowed) {
          setIsAiEvalAllowed(true);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [currentUser.id]);

  const [activeTab, setActiveTab] = useState<'practice' | 'test-series' | 'history' | 'analytics' | 'syllabus' | 'announcements' | 'profile' | 'ai-evaluation'>(() => {
    try {
      const saved = localStorage.getItem('rbi_gradeb_dashboard_tab');
      if (saved && ['practice', 'test-series', 'history', 'analytics', 'syllabus', 'announcements', 'profile', 'ai-evaluation'].includes(saved)) {
        return saved as any;
      }
    } catch {}
    return 'practice';
  });

  // Practice Mode Sub-tab: 'standard' (ESI/FM/Essay) vs 'precis' (Paper II Precis Writing)
  const [practiceSubTab, setPracticeSubTab] = useState<'standard' | 'precis'>('standard');

  // Précis Evaluation Modal for reviewing audit and prompt
  const [activePrecisAttemptForModal, setActivePrecisAttemptForModal] = useState<Attempt | null>(null);

  const handleTabChange = (tab: 'practice' | 'test-series' | 'history' | 'analytics' | 'syllabus' | 'announcements' | 'profile' | 'ai-evaluation') => {
    setActiveTab(tab);
    try {
      localStorage.setItem('rbi_gradeb_dashboard_tab', tab);
    } catch {}
  };

  const [pdfStyle, setPdfStyle] = useState<'clean' | 'ruled' | 'grid'>('clean');

  // Legal Modal State
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<'disclaimer' | 'terms' | 'privacy' | 'contact'>('disclaimer');

  // Candidate Raw Script Modal State
  const [viewingScriptAttempt, setViewingScriptAttempt] = useState<Attempt | null>(null);
  const [copiedScriptText, setCopiedScriptText] = useState(false);

  // User Dropdown in Header
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Mobile More Navigation Sheet
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false);

  // Expanded Profile stats on desktop / mobile
  const [isMoreStatsExpanded, setIsMoreStatsExpanded] = useState(false);

  // Close user dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCopyScriptText = () => {
    if (viewingScriptAttempt?.answer) {
      navigator.clipboard.writeText(viewingScriptAttempt.answer);
      setCopiedScriptText(true);
      setTimeout(() => setCopiedScriptText(false), 2000);
    }
  };

  const openLegal = (tab: 'disclaimer' | 'terms' | 'privacy' | 'contact') => {
    setLegalTab(tab);
    setIsLegalModalOpen(true);
  };

  // Activity Guard State
  const [activityStatus, setActivityStatus] = useState<ActivityStatusResponse | null>(null);
  const [dismissedWarningToday, setDismissedWarningToday] = useState<boolean>(() => {
    try {
      const savedDate = sessionStorage.getItem('dismissed_daily_warning_date');
      const todayIST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
      return savedDate === todayIST;
    } catch {
      return false;
    }
  });
  const [showAppealModal, setShowAppealModal] = useState(false);
  const [appealQuestions, setAppealQuestions] = useState<AppealQuestion[]>([]);
  const [appealAnswers, setAppealAnswers] = useState<Record<string, string>>({});
  const [submittingAppeal, setSubmittingAppeal] = useState(false);
  const [appealError, setAppealError] = useState('');
  const [appealSuccess, setAppealSuccess] = useState('');
  const [activeAppeal, setActiveAppeal] = useState<UnblockAppeal | null>(null);
  const [acknowledgingWarning, setAcknowledgingWarning] = useState(false);

  // Fetch activity status on mount and when attempts change
  const fetchActivityStatus = async () => {
    if (!currentUser?.id) return;
    try {
      const res = await fetch(`/api/activity/status?userId=${currentUser.id}`);
      if (res.ok) {
        const data = await res.json();
        setActivityStatus(data);
      }
    } catch (e) {
      console.error("Error fetching activity status:", e);
    }
  };

  useEffect(() => {
    fetchActivityStatus();
  }, [currentUser.id, attempts.length]);

  // Load appeal questions & user appeal history
  const loadAppealData = async () => {
    try {
      const qRes = await fetch('/api/appeal-questions');
      if (qRes.ok) {
        const qData = await qRes.json();
        setAppealQuestions(qData);
      }
      const aRes = await fetch(`/api/appeals?userId=${currentUser.id}`);
      if (aRes.ok) {
        const aData = await aRes.json();
        setActiveAppeal(aData.appeal || null);
      }
    } catch (e) {
      console.error("Error loading appeal data:", e);
    }
  };

  useEffect(() => {
    if (showAppealModal || activityStatus?.activityStatus === 'blocked') {
      loadAppealData();
    }
  }, [showAppealModal, activityStatus?.activityStatus]);

  // Acknowledge typing integrity notice
  const handleAcknowledgeWarning = async () => {
    setAcknowledgingWarning(true);
    try {
      const res = await fetch('/api/activity/ack-warning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
      });
      if (res.ok) {
        setActivityStatus(prev => prev ? { ...prev, integrityWarningUnacknowledged: false } : null);
      }
    } catch (e) {
      console.error("Failed to acknowledge warning:", e);
    } finally {
      setAcknowledgingWarning(false);
    }
  };

  // Helper for counting words in appeal responses
  const countAnswerWords = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).filter(Boolean).length;
  };

  // Submit appeal handler
  const handleSubmitAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setAppealError('');
    setAppealSuccess('');

    for (const q of appealQuestions) {
      const ans = appealAnswers[q.id] || '';
      const wCount = countAnswerWords(ans);
      if (wCount < 15 || wCount > 150) {
        setAppealError(`Answer to "${q.question.substring(0, 35)}..." must be between 15 and 150 words (currently ${wCount} words).`);
        return;
      }
    }

    setSubmittingAppeal(true);
    try {
      const answersPayload = appealQuestions.map(q => ({
        questionId: q.id,
        question: q.question,
        answer: (appealAnswers[q.id] || '').trim(),
        wordCount: countAnswerWords(appealAnswers[q.id] || '')
      }));

      const res = await fetch('/api/appeals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          username: currentUser.username,
          answers: answersPayload
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setAppealError(data.error || "Failed to submit appeal");
      } else {
        setAppealSuccess("Your unblock appeal has been submitted successfully for administrator review.");
        setActiveAppeal(data.appeal);
        fetchActivityStatus();
      }
    } catch (err: any) {
      setAppealError(err.message || "An unexpected error occurred");
    } finally {
      setSubmittingAppeal(false);
    }
  };

  // Calculate IST midnight countdown
  const getISTMidnightCountdown = () => {
    const now = new Date();
    const utcMs = now.getTime() + (now.getTimezoneOffset() * 60000);
    const istMs = utcMs + (5.5 * 3600000);
    const istDate = new Date(istMs);
    const midnightIST = new Date(istMs);
    midnightIST.setHours(24, 0, 0, 0);
    const diffMs = midnightIST.getTime() - istDate.getTime();
    const hours = Math.floor(diffMs / 3600000);
    const minutes = Math.floor((diffMs % 3600000) / 60000);
    return `${hours}h ${minutes}m`;
  };

  // Auto-blocking permanently closed — platform accessible to all
  const isWritingBlocked = false;

  // Practice Form State
  const [customQuestion, setCustomQuestion] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState('');
  const [marks, setMarks] = useState<10 | 15>(15);
  const [customTag, setCustomTag] = useState('ESI');
  const [isFreeStyle, setIsFreeStyle] = useState<boolean>(false);
  const [isFreeWords, setIsFreeWords] = useState<boolean>(false);

  // History search/filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMarks, setFilterMarks] = useState<string>('all');
  const [filterTag, setFilterTag] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'words-desc' | 'time-desc'>('date-desc');

  // Update form fields when preset changes
  const handlePresetSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    setSelectedPresetId(id);
    if (id) {
      const selected = presetQuestions.find(p => p.id === id);
      if (selected) {
        setCustomQuestion(selected.question);
        setMarks(selected.marks);
        setCustomTag(selected.tag);
      }
    } else {
      setCustomQuestion('');
    }
  };

  // Surprise me with a question (random preset picker)
  const handleSurpriseMe = () => {
    if (!presetQuestions || presetQuestions.length === 0) return;
    const randomIndex = Math.floor(Math.random() * presetQuestions.length);
    const randomItem = presetQuestions[randomIndex];
    setSelectedPresetId(randomItem.id);
    setCustomQuestion(randomItem.question);
    setMarks(randomItem.marks);
    setCustomTag(randomItem.tag);
    setPracticeSubTab('standard');
    setActiveTab('practice');
    try {
      const el = document.getElementById('practice-card');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } catch {}
  };

  const handleStartSessionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customQuestion.trim()) {
      alert("Please provide or select a question prompt before starting.");
      return;
    }
    onStartPractice(customQuestion.trim(), marks, customTag, { isFreeStyle, isFreeWords });
  };

  // Filter and sort user attempts
  const userAttempts = attempts.filter(a => {
    if (a.userId === currentUser.id) return true;
    if (currentUser.username && a.studentName && a.studentName.trim().toLowerCase() === currentUser.username.trim().toLowerCase()) return true;
    if (currentUser.name && a.studentName && a.studentName.trim().toLowerCase() === currentUser.name.trim().toLowerCase()) return true;
    return false;
  });

  const filteredAttempts = userAttempts.filter(att => {
    const matchesSearch = att.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (att.tag && att.tag.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesMarks = filterMarks === 'all' ? true : att.marks.toString() === filterMarks;
    const matchesTag = filterTag === 'all' ? true : att.tag === filterTag;
    return matchesSearch && matchesMarks && matchesTag;
  }).sort((a, b) => {
    if (sortBy === 'date-desc') return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
    if (sortBy === 'date-asc') return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
    if (sortBy === 'words-desc') return b.wordCount - a.wordCount;
    if (sortBy === 'time-desc') return b.timeTakenSeconds - a.timeTakenSeconds;
    return 0;
  });

  // Calculate quick stats — all user attempts contribute to speed/streaks/averages
  const countedUserAttempts = useMemo(() => {
    return userAttempts;
  }, [userAttempts]);

  const totalWritten = countedUserAttempts.length;
  const avgWords = totalWritten > 0 ? Math.round(countedUserAttempts.reduce((sum, a) => sum + a.wordCount, 0) / totalWritten) : 0;
  
  // Average writing time
  const avgTimeSeconds = totalWritten > 0 ? Math.round(countedUserAttempts.reduce((sum, a) => sum + a.timeTakenSeconds, 0) / totalWritten) : 0;
  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}m ${s}s`;
  };

  // Shortest & Longest answer written
  const shortestWordCount = totalWritten > 0 ? Math.min(...countedUserAttempts.map(a => a.wordCount)) : 0;
  const longestWordCount = totalWritten > 0 ? Math.max(...countedUserAttempts.map(a => a.wordCount)) : 0;

  // Streak calculation (consecutive days of practice using counted attempts)
  const calculateStreak = () => {
    const dates: string[] = countedUserAttempts.map(a => new Date(a.submittedAt).toDateString());
    const uniqueDates = Array.from(new Set(dates)).map(d => new Date(d as string));
    uniqueDates.sort((a, b) => b.getTime() - a.getTime());
    
    let streak = 0;
    let expectedDate = new Date();
    expectedDate.setHours(0,0,0,0);
    
    const firstAttemptDate = uniqueDates[0];
    if (!firstAttemptDate) return 0;
    firstAttemptDate.setHours(0,0,0,0);
    
    const diffTime = expectedDate.getTime() - firstAttemptDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays > 1) {
      return 0;
    }

    expectedDate = firstAttemptDate;
    streak = 1;

    for (let i = 1; i < uniqueDates.length; i++) {
      const nextDate = uniqueDates[i];
      nextDate.setHours(0,0,0,0);
      
      const dayDiff = (expectedDate.getTime() - nextDate.getTime()) / (1000 * 60 * 60 * 24);
      if (dayDiff === 1) {
        streak++;
        expectedDate = nextDate;
      } else if (dayDiff > 1) {
        break;
      }
    }
    return streak;
  };

  const currentStreak = calculateStreak();

  const [rankTiers, setRankTiers] = useState<RankTierConfig[]>(() => getStoredRankTiers());

  useEffect(() => {
    const handleDbUpdate = () => {
      setRankTiers(getStoredRankTiers());
    };
    window.addEventListener('rbi_database_updated', handleDbUpdate);
    return () => window.removeEventListener('rbi_database_updated', handleDbUpdate);
  }, []);

  // Progress calculations (Ranks, Weekly Trail, Quests, Inky speech)
  const rankInfo = useMemo(() => getRankInfo(totalWritten, rankTiers), [totalWritten, rankTiers]);
  const weekData = useMemo(() => getWeekJourneyData(userAttempts), [userAttempts]);
  const dailyQuests = useMemo(() => getDailyQuests(userAttempts), [userAttempts]);
  const inkySpeechQuote = useMemo(() => {
    return getInkyQuote(weekData.isTodayDone, !!activeDraft, currentUser.name);
  }, [weekData.isTodayDone, activeDraft, currentUser.name]);

  // Handle Quest Triggers
  const handleTriggerQuest = (quest: QuestItem) => {
    if (quest.actionType === 'standard') {
      setPracticeSubTab('standard');
      setActiveTab('practice');
    } else if (quest.actionType === 'precis') {
      setPracticeSubTab('precis');
      setActiveTab('practice');
    } else if (quest.actionType === 'tag' && quest.targetTag) {
      setCustomTag(quest.targetTag);
      setPracticeSubTab('standard');
      setActiveTab('practice');
    }
    try {
      const el = document.getElementById('practice-card');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } catch {}
  };

  // Time-of-day greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  // Export history to CSV
  const handleExportCSV = () => {
    if (userAttempts.length === 0) {
      alert("No practice sessions available to export.");
      return;
    }

    const headers = ["ID", "Submitted At", "Question", "Marks", "Word Count", "Time Taken (Seconds)", "WPM", "Section Tag"];
    const rows = userAttempts.map(a => [
      a.id,
      new Date(a.submittedAt).toLocaleString(),
      `"${a.question.replace(/"/g, '""')}"`,
      a.marks,
      a.wordCount,
      a.timeTakenSeconds,
      a.wpm || 'N/A',
      a.tag || 'ESI'
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `RBI_Descriptive_Practice_History_${currentUser.username}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div id="dashboard-container" className={`${USE_STUDY_DESK_UI ? 'sd-theme ' : ''}bg-[#FFFDF8] min-h-screen flex flex-col font-sans text-[#3B3556] relative overflow-x-clip selection:bg-[#E6E0FF] selection:text-[#3B3556]`}>
      
      {/* Soft Decorative Corner Blobs */}
      <div 
        aria-hidden="true" 
        className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-[#FFE3D3] opacity-35 blur-3xl z-0" 
      />
      <div 
        aria-hidden="true" 
        className="pointer-events-none absolute top-48 -right-32 w-96 h-96 rounded-full bg-[#E6E0FF] opacity-30 blur-3xl z-0" 
      />

      {/* Decorative Doodles */}
      <DoodleDecor />

      {/* 1. SLIM TOP BAR */}
      <header className="bg-white/80 backdrop-blur-md border-b border-[#F1EDF7] py-2.5 px-4 sm:px-6 sticky top-0 z-40 shadow-xs">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          {/* Brand Logo & Name */}
          <div className="sd-header-brand flex items-center gap-2.5">
            <BrandLogo variant="light" size="sm" />
            <div className="flex flex-col">
              <span className="sd-header-title font-display font-bold text-sm sm:text-base text-[#3B3556] leading-tight">
                Descripto Pro
              </span>
              <span className="sd-header-subtitle hidden sm:inline text-[10px] text-[#7A7592] font-mono leading-none">
                RBI Grade B Phase II Journey
              </span>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Mint "Today's answer done ✓" Sticker Chip */}
            {activityStatus?.todayCounted ? (
              <div className="sd-today-done-chip bg-[#D8F3E6] text-[#227B52] border-2 border-white shadow-xs px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold flex items-center gap-1.5 sticker-badge rotate-1">
                <span className="text-xs">✓</span>
                <span>Today’s answer done</span>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-1 text-[11px] text-[#7A7592] bg-[#F7F5FC] px-2.5 py-1 rounded-full font-mono">
                <Clock className="w-3 h-3 text-[#6F7BF7]" />
                <span>Midnight IST: {getISTMidnightCountdown()}</span>
              </div>
            )}

            {/* Avatar Pill & Menu Dropdown */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="sd-avatar-btn flex items-center gap-1.5 bg-[#E6E0FF] hover:bg-[#D9D1FC] text-[#3B3556] p-1 sm:px-2.5 sm:py-1 rounded-full transition-all border border-white shadow-xs cursor-pointer active:scale-95"
                aria-expanded={isUserMenuOpen}
                aria-label="User account menu"
              >
                <div className="sd-avatar-circle w-7 h-7 rounded-full bg-[#6F7BF7] text-white font-display font-bold text-xs flex items-center justify-center sticker-badge">
                  {currentUser.name ? currentUser.name[0].toUpperCase() : 'U'}
                </div>
                <span className="hidden sm:inline text-xs font-bold max-w-[100px] truncate text-left">
                  {currentUser.name.split(' ')[0]}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 text-[#7A7592] transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Menu */}
              {isUserMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl p-2.5 shadow-xl border border-[#E6E0FF] z-50 text-xs space-y-2 animate-in fade-in zoom-in-95 duration-150">
                  <div className="p-2 bg-[#F7F5FC] rounded-xl border border-[#F1EDF7]">
                    <div className="font-bold text-[#3B3556] truncate">{currentUser.name}</div>
                    <div className="text-[10px] text-[#7A7592] font-mono">@{currentUser.username}</div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#4CC38A]" />
                      <span className="text-[10px] font-bold uppercase font-mono text-[#227B52]">
                        Active Aspirant
                      </span>
                    </div>
                  </div>

                  <div className="pt-1 border-t border-[#F1EDF7] space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        handleTabChange('profile');
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-[#F7F5FC] text-[#3B3556] font-semibold flex items-center gap-2 cursor-pointer"
                    >
                      <User className="w-3.5 h-3.5 text-[#6F7BF7]" /> Profile & Stats
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-[#FFDCE5] text-[#FF8E72] font-semibold flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* 2. GUARD SLOT (Restyled as Inky's Note Cards - Calm & Friendly) */}
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-3 space-y-3 z-10">

      </div>

      {/* 3. "PICK UP WHERE YOU LEFT OFF" DRAFT STICKY NOTE */}
      {activeDraft && (
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-3 z-10">
          <div className="bg-[#FFF1B8] border border-[#FFD269]/60 rounded-3xl p-5 clay-card relative shadow-md">
            {/* Top decorative tape sticker */}
            <div 
              aria-hidden="true" 
              className="absolute -top-3 left-1/2 -translate-x-1/2 w-24 h-6 bg-white/70 backdrop-blur-xs rounded-sm rotate-1 border border-black/5 shadow-2xs pointer-events-none" 
            />

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-1">
              <div className="flex items-start gap-3.5">
                <InkyMascot mood="pencil" size="md" className="shrink-0" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#3B3556] bg-white/80 px-2.5 py-0.5 rounded-full font-mono">
                      Incomplete Draft
                    </span>
                    <span className="text-xs font-bold text-[#7A7592]">
                      {activeDraft.marks}M • {activeDraft.tag}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm sm:text-base text-[#3B3556] font-display mt-1 line-clamp-2">
                    "{activeDraft.question}"
                  </h4>
                  <p className="text-[11px] text-[#7A7592] mt-0.5">
                    Crash protection preserved your text safely. Ready to finish writing?
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={onResumeDraft}
                  className="bg-[#6F7BF7] hover:bg-[#5E6CE6] text-white font-bold text-xs px-5 py-2.5 rounded-2xl clay-button flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Resume Draft
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm("Are you sure you want to discard this draft? This will clear unsaved text.")) {
                      onDiscardDraft();
                    }
                  }}
                  className="text-xs font-bold text-[#7A7592] hover:text-[#FF8E72] px-3 py-2 transition-colors cursor-pointer"
                >
                  Discard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DESKTOP TAB NAVIGATION (Clean single-row strip above main content) */}
      <div className="sd-tabs-outer hidden md:block max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 z-10">
        <nav className="sd-tabs-nav bg-white/80 backdrop-blur-sm p-1.5 rounded-2xl border border-[#E6E0FF] shadow-xs flex items-center justify-between gap-1 overflow-x-auto no-scrollbar">
          <button
            onClick={() => handleTabChange('practice')}
            className={`flex items-center gap-2 px-3.5 lg:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'practice'
                ? 'bg-[#6F7BF7] text-white shadow-xs'
                : 'text-[#7A7592] hover:text-[#3B3556] hover:bg-[#F7F5FC]'
            }`}
          >
            <Play className="w-3.5 h-3.5 fill-current shrink-0" />
            <span>Practice Terminal</span>
          </button>

          <button
            onClick={() => handleTabChange('test-series')}
            className={`flex items-center gap-2 px-3.5 lg:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'test-series'
                ? 'bg-[#6F7BF7] text-white shadow-xs'
                : 'text-[#7A7592] hover:text-[#3B3556] hover:bg-[#F7F5FC]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Test Series</span>
            <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold uppercase font-mono ${
              activeTab === 'test-series' ? 'bg-white/25 text-white' : 'bg-[#E6E0FF] text-[#6F7BF7]'
            }`}>
              Phase II
            </span>
          </button>

          {isAiEvalAllowed && (
            <button
              onClick={() => handleTabChange('ai-evaluation')}
              className={`flex items-center gap-2 px-3.5 lg:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'ai-evaluation'
                  ? 'bg-[#6F7BF7] text-white shadow-xs'
                  : 'text-[#7A7592] hover:text-[#3B3556] hover:bg-[#F7F5FC]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-400" />
              <span>AI Evaluation</span>
              <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold uppercase font-mono ${
                activeTab === 'ai-evaluation' ? 'bg-white/25 text-white' : 'bg-[#E6E0FF] text-[#6F7BF7]'
              }`}>
                RBI
              </span>
            </button>
          )}

          <button
            onClick={() => handleTabChange('history')}
            className={`flex items-center gap-2 px-3.5 lg:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'history'
                ? 'bg-[#6F7BF7] text-white shadow-xs'
                : 'text-[#7A7592] hover:text-[#3B3556] hover:bg-[#F7F5FC]'
            }`}
          >
            <History className="w-3.5 h-3.5 shrink-0" />
            <span>Attempt History</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
              activeTab === 'history' ? 'bg-white/25 text-white' : 'bg-[#E6E0FF] text-[#6F7BF7]'
            }`}>
              {totalWritten}
            </span>
          </button>

          <button
            onClick={() => handleTabChange('analytics')}
            className={`flex items-center gap-2 px-3.5 lg:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'analytics'
                ? 'bg-[#6F7BF7] text-white shadow-xs'
                : 'text-[#7A7592] hover:text-[#3B3556] hover:bg-[#F7F5FC]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 shrink-0" />
            <span>Analytics</span>
          </button>

          <button
            onClick={() => handleTabChange('syllabus')}
            className={`flex items-center gap-2 px-3.5 lg:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'syllabus'
                ? 'bg-[#6F7BF7] text-white shadow-xs'
                : 'text-[#7A7592] hover:text-[#3B3556] hover:bg-[#F7F5FC]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Syllabus Matrix</span>
          </button>

          <button
            onClick={() => handleTabChange('announcements')}
            className={`flex items-center gap-2 px-3.5 lg:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'announcements'
                ? 'bg-[#6F7BF7] text-white shadow-xs'
                : 'text-[#7A7592] hover:text-[#3B3556] hover:bg-[#F7F5FC]'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5 shrink-0" />
            <span>Announcements</span>
            {announcements.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-[#FF8E72] shrink-0" />
            )}
          </button>

          <button
            onClick={() => handleTabChange('profile')}
            className={`flex items-center gap-2 px-3.5 lg:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'profile'
                ? 'bg-[#6F7BF7] text-white shadow-xs'
                : 'text-[#7A7592] hover:text-[#3B3556] hover:bg-[#F7F5FC]'
            }`}
          >
            <User className="w-3.5 h-3.5 shrink-0" />
            <span>Profile</span>
          </button>
        </nav>
      </div>

      {/* MAIN CONTENT BODY */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 pb-28 md:pb-16 z-10 space-y-6">
        
        {/* TAB 1: PRACTICE TERMINAL & HABIT HUB */}
        {activeTab === 'practice' && (
          <div className="space-y-6">
            
            {/* 4. TODAY CARD (Warm handwritten greeting + Inky + Streak + Ring) */}
            <div className="sd-today-card bg-white rounded-3xl p-5 sm:p-7 clay-card border border-[#E6E0FF]/60 relative overflow-hidden">
              <div className="sd-today-layout flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                
                {/* Left side: Greeting + Inky with Speech Bubble */}
                <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-5 min-w-0 flex-1">
                  <div className="sd-today-inky-wrap shrink-0">
                    <InkyMascot
                      mood={weekData.isTodayDone ? 'cheering' : activeDraft ? 'pencil' : 'happy'}
                      size="lg"
                      bubbleText={inkySpeechQuote}
                      className="shrink-0 -mt-1"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span 
                      className="sd-greeting-hand text-lg sm:text-xl text-[#FF8E72] font-bold block"
                      style={{ fontFamily: 'var(--font-caveat), Caveat, cursive, sans-serif' }}
                    >
                      {getGreeting()}, {currentUser.name.split(' ')[0]} ✨
                    </span>
                    <h2 className="sd-today-heading text-xl sm:text-2xl font-bold font-display text-[#3B3556] mt-0.5 leading-snug">
                      {weekData.isTodayDone
                        ? "Today's Writing Goal Completed!"
                        : "Ready to write your answer today?"}
                    </h2>
                    <p className="sd-today-subtext text-xs sm:text-sm text-[#7A7592] mt-1 max-w-md leading-relaxed">
                      Every single answer hones your real exam instincts. Stay calm and type naturally.
                    </p>

                    {/* Quick Action Links */}
                    <div className="sd-today-actions flex flex-wrap items-center gap-3 mt-4">
                      {activeDraft ? (
                        <button
                          type="button"
                          onClick={onResumeDraft}
                          className="bg-[#6F7BF7] hover:bg-[#5E6CE6] text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-2xl clay-button transition-all cursor-pointer active:scale-95 flex items-center gap-2"
                        >
                          <RotateCcw className="w-4 h-4" /> Continue Draft
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              const el = document.getElementById('practice-card');
                              if (el) el.scrollIntoView({ behavior: 'smooth' });
                            } catch {}
                          }}
                          className="bg-[#6F7BF7] hover:bg-[#5E6CE6] text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-2xl clay-button transition-all cursor-pointer active:scale-95 flex items-center gap-2"
                        >
                          <Play className="w-4 h-4 fill-current" /> Start Writing
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleSurpriseMe}
                        className="text-xs font-bold text-[#6F7BF7] hover:text-[#5E6CE6] bg-[#E6E0FF]/50 hover:bg-[#E6E0FF] px-3.5 py-2.5 rounded-2xl transition-all cursor-pointer flex items-center gap-1.5"
                      >
                        <Shuffle className="w-3.5 h-3.5" /> Surprise me with a question
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right side: Progress Ring & Streak Bubbles */}
                <div className="sd-today-stats-row flex items-center gap-4 sm:gap-6 self-stretch lg:self-auto justify-around lg:justify-end border-t lg:border-t-0 lg:border-l border-[#F1EDF7] pt-4 lg:pt-0 lg:pl-6 shrink-0">
                  {/* Today Ring */}
                  <div className="flex flex-col items-center text-center">
                    <div className={`sd-stat-bubble ${weekData.isTodayDone ? 'sd-stat-done ' : ''}w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full flex flex-col items-center justify-center sticker-badge transition-all ${
                      weekData.isTodayDone
                        ? 'bg-[#D8F3E6] text-[#227B52]'
                        : 'bg-[#DCEBFF] text-[#6F7BF7]'
                    }`}>
                      {weekData.isTodayDone ? (
                        <>
                          <span className="text-lg">✓</span>
                          <span className="text-[10px] font-bold font-mono">Done</span>
                        </>
                      ) : (
                        <>
                          <span className="text-sm font-bold font-mono">0 / 1</span>
                          <span className="text-[9px] font-bold uppercase">Today</span>
                        </>
                      )}
                    </div>
                    {weekData.bonusCount > 0 && (
                      <span className="text-[10px] font-bold text-[#4CC38A] mt-1 bg-[#D8F3E6] px-2 py-0.5 rounded-full">
                        +{weekData.bonusCount} bonus
                      </span>
                    )}
                  </div>

                  {/* Streak Bubble */}
                  <div className="flex flex-col items-center text-center">
                    <div className="sd-stat-bubble w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full bg-[#FFE3D3] text-[#3B3556] flex flex-col items-center justify-center sticker-badge -rotate-2">
                      <span className="text-base sm:text-lg">🔥</span>
                      <span className="text-xs sm:text-sm font-bold font-mono">{currentStreak}d</span>
                    </div>
                    <span className="text-[10px] font-bold text-[#7A7592] mt-1 uppercase font-mono">Streak</span>
                  </div>

                  {/* Total Scripts Bubble */}
                  <div className="flex flex-col items-center text-center">
                    <div className="sd-stat-bubble w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full bg-[#E6E0FF] text-[#3B3556] flex flex-col items-center justify-center sticker-badge rotate-2">
                      <span className="text-base sm:text-lg">📚</span>
                      <span className="text-xs sm:text-sm font-bold font-mono">{totalWritten}</span>
                    </div>
                    <span className="text-[10px] font-bold text-[#7A7592] mt-1 uppercase font-mono">Total</span>
                  </div>

                </div>

              </div>
            </div>

            {/* 5. THIS WEEK JOURNEY PATH (Hidden in Study Desk mode where compact Week Trail sits in right planner column) */}
            <div className="sd-hide-when-active">
              <JourneyPath weekData={weekData} />
            </div>

            {/* 6. DAILY QUESTS (Hidden in Study Desk mode where Today's Plan checklist sits in right planner column) */}
            <div className="sd-hide-when-active">
              <QuestsCard 
                quests={dailyQuests} 
                onTriggerQuest={handleTriggerQuest} 
              />
            </div>

            {/* TWO-COLUMN SECTION (Practice Form on Left, Study Planner & Rank & Corner on Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2 items-start">
              
              {/* LEFT: 8. PRACTICE CARD */}
              <div className="lg:col-span-2 min-w-0 space-y-5" id="practice-card">
                
                {/* Segmented Mode Switch: Standard Descriptive vs Précis */}
                <div className="sd-mode-segmented bg-white p-1.5 rounded-3xl border border-[#E6E0FF] clay-card-sm flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPracticeSubTab('standard')}
                    className={`flex-1 py-3 px-4 rounded-2xl text-xs sm:text-sm font-bold font-display transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      practiceSubTab === 'standard'
                        ? 'bg-[#6F7BF7] text-white shadow-xs'
                        : 'text-[#7A7592] hover:text-[#3B3556] hover:bg-[#F7F5FC]'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    <span>Standard Descriptive (ESI / FM / Essay)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPracticeSubTab('precis')}
                    className={`flex-1 py-3 px-4 rounded-2xl text-xs sm:text-sm font-bold font-display transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      practiceSubTab === 'precis'
                        ? 'bg-[#FFF1B8] text-[#3B3556] shadow-xs'
                        : 'text-[#7A7592] hover:text-[#3B3556] hover:bg-[#F7F5FC]'
                    }`}
                  >
                    <BookOpen className="w-4 h-4 text-[#6F7BF7]" />
                    <span>Précis Writing (Paper II)</span>
                    <span className="bg-[#3B3556] text-[#FFF1B8] text-[10px] font-bold px-2 py-0.5 rounded-full font-mono">
                      30M · 30m
                    </span>
                  </button>
                </div>

                {/* Sub-view: Précis vs Standard */}
                {practiceSubTab === 'precis' ? (
                  <div className="sd-notebook-card bg-white rounded-3xl p-5 sm:p-7 clay-card border border-[#E6E0FF]/60 space-y-4">
                    <PrecisSetupPanel
                      passages={precisPassages}
                      userAttempts={attempts}
                      onStartExam={(cfg) => {
                        if (onStartPrecisPractice) {
                          onStartPrecisPractice(cfg);
                        } else {
                          onStartPractice(cfg.question, 15, cfg.tag);
                        }
                      }}
                    />
                  </div>
                ) : (
                  /* Standard Descriptive 3-Step Card */
                  <div className="sd-notebook-card bg-white rounded-3xl p-5 sm:p-7 clay-card border border-[#E6E0FF]/60 space-y-6">
                    
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-[#F1EDF7] pb-4">
                      <div>
                        <h3 className="text-base sm:text-lg font-bold font-display text-[#3B3556]">
                          Configure Practice Prompt
                        </h3>
                        <p className="text-xs text-[#7A7592] mt-0.5">
                          Follow the 3 gentle steps to enter the immersive exam terminal.
                        </p>
                      </div>
                      <span className="text-[11px] font-bold font-mono text-[#6F7BF7] bg-[#E6E0FF] px-2.5 py-1 rounded-full">
                        Step-by-Step
                      </span>
                    </div>

                    {/* Study Desk 3-Step Visual Progress Bar */}
                    <StudyDeskStepper
                      hasQuestion={customQuestion.trim().length > 0}
                      hasOptions={Boolean(marks && customTag)}
                    />

                    <form onSubmit={handleStartSessionSubmit} className="space-y-6">
                      
                      {/* STEP 1: CHOOSE YOUR QUESTION */}
                      <div className="space-y-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-[#E6E0FF] text-[#6F7BF7] font-bold text-xs flex items-center justify-center font-mono">
                            1
                          </div>
                          <span className="font-bold text-sm text-[#3B3556] font-display">
                            Choose Your Question
                          </span>
                        </div>

                        {/* Candidate Name (Locked with gentle badge) */}
                        <div className="flex items-center justify-between bg-[#F7F5FC] px-3.5 py-2.5 rounded-2xl border border-[#E6E0FF]">
                          <span className="text-xs text-[#7A7592]">Enrolled Candidate</span>
                          <span className="text-xs font-bold text-[#3B3556] flex items-center gap-1.5 font-mono">
                            <Lock className="w-3 h-3 text-[#7A7592]" /> {currentUser.name}
                          </span>
                        </div>

                        {/* Preset Dropdown */}
                        <div className="min-w-0">
                          <div className="flex justify-between items-center mb-1.5">
                            <label className="text-xs font-bold text-[#7A7592]">
                              Preset Question Bank
                            </label>
                            <span className="text-[10px] font-mono text-[#6F7BF7] bg-[#DCEBFF] px-2 py-0.5 rounded-full font-bold">
                              {presetQuestions.length} Questions Available
                            </span>
                          </div>
                          <PresetQuestionBankFilter
                            presetQuestions={presetQuestions}
                            selectedPresetId={selectedPresetId}
                            onSelectPreset={handlePresetSelect}
                            userAttempts={countedUserAttempts}
                          >
                          <select
                            value={selectedPresetId}
                            onChange={handlePresetSelect}
                            className="w-full min-w-0 max-w-full truncate bg-[#FFFDF8] border border-[#E6E0FF] text-[#3B3556] text-xs sm:text-sm rounded-2xl px-3.5 py-3 focus:outline-none focus:ring-2 focus:ring-[#6F7BF7]/30 focus:border-[#6F7BF7] transition-all"
                          >
                            <option value="">-- Choose from curated RBI Grade B questions --</option>
                            {presetQuestions.map((p, idx) => (
                              <option key={p.id} value={p.id}>
                                Q{idx + 1}. [{p.tag} • {p.marks}M] {p.question.length > 110 ? `${p.question.slice(0, 110)}...` : p.question}
                              </option>
                            ))}
                          </select>
                          </PresetQuestionBankFilter>
                        </div>

                        {/* Lined-paper Question Textarea */}
                        <div>
                          <div className="flex justify-between items-center mb-1.5">
                            <label className="text-xs font-bold text-[#7A7592]">
                              Descriptive Question Prompt
                            </label>
                            <span className={`text-[10px] font-mono font-bold ${
                              customQuestion.length >= 480 ? 'text-[#FF8E72]' : 'text-[#7A7592]'
                            }`}>
                              {customQuestion.length} / 500 characters
                            </span>
                          </div>
                          <textarea
                            value={customQuestion}
                            onChange={(e) => {
                              setCustomQuestion(e.target.value);
                              setSelectedPresetId('');
                            }}
                            placeholder="Type or paste the exam question prompt here..."
                            rows={3}
                            maxLength={500}
                            className="w-full bg-[#FFFDF8] border border-[#E6E0FF] text-[#3B3556] text-xs sm:text-sm rounded-2xl p-3.5 focus:outline-none focus:ring-2 focus:ring-[#6F7BF7]/30 focus:border-[#6F7BF7] transition-all lined-paper leading-relaxed"
                          />
                        </div>
                      </div>

                      {/* STEP 2: SET MARKS AND TOPIC */}
                      <div className="space-y-3.5 pt-2 border-t border-[#F1EDF7]">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-[#E6E0FF] text-[#6F7BF7] font-bold text-xs flex items-center justify-center font-mono">
                            2
                          </div>
                          <span className="font-bold text-sm text-[#3B3556] font-display">
                            Set Marks & Topic Category
                          </span>
                        </div>

                        {/* Marks Selectable Cards */}
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => setMarks(10)}
                            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                              marks === 10
                                ? 'bg-[#E6E0FF]/60 border-[#6F7BF7] ring-2 ring-[#6F7BF7]/20 shadow-xs'
                                : 'bg-white border-[#E6E0FF] hover:bg-[#F7F5FC]'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-xs sm:text-sm text-[#3B3556]">10 Marks</span>
                              {marks === 10 && <Check className="w-4 h-4 text-[#6F7BF7]" />}
                            </div>
                            <span className="text-[11px] text-[#7A7592] mt-0.5 block font-mono">
                              400 Words Limit
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setMarks(15)}
                            className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                              marks === 15
                                ? 'bg-[#E6E0FF]/60 border-[#6F7BF7] ring-2 ring-[#6F7BF7]/20 shadow-xs'
                                : 'bg-white border-[#E6E0FF] hover:bg-[#F7F5FC]'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-xs sm:text-sm text-[#3B3556]">15 Marks</span>
                              {marks === 15 && <Check className="w-4 h-4 text-[#6F7BF7]" />}
                            </div>
                            <span className="text-[11px] text-[#7A7592] mt-0.5 block font-mono">
                              600 Words Limit
                            </span>
                          </button>
                        </div>

                         {/* Timer Mode Option: Timed vs Free Style */}
                        <div>
                          <label className="text-xs font-bold text-[#7A7592] block mb-1.5">
                            Timing Mode
                          </label>
                          <div className="grid grid-cols-2 gap-3">
                            <button
                              type="button"
                              onClick={() => setIsFreeStyle(false)}
                              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                                !isFreeStyle
                                  ? 'bg-[#E6E0FF]/60 border-[#6F7BF7] ring-2 ring-[#6F7BF7]/20 shadow-xs'
                                  : 'bg-white border-[#E6E0FF] hover:bg-[#F7F5FC]'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-xs text-[#3B3556]">Standard Timed</span>
                                {!isFreeStyle && <Check className="w-3.5 h-3.5 text-[#6F7BF7]" />}
                              </div>
                              <span className="text-[10px] text-[#7A7592] mt-0.5 block font-mono">
                                {marks === 10 ? '20 Mins' : '30 Mins'} Countdown
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setIsFreeStyle(true)}
                              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                                isFreeStyle
                                  ? 'bg-[#D8F3E6] border-[#4CC38A] ring-2 ring-[#4CC38A]/20 shadow-xs'
                                  : 'bg-white border-[#E6E0FF] hover:bg-[#F7F5FC]'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-xs text-[#227B52] flex items-center gap-1">
                                  <span>✨ Free Style</span>
                                </span>
                                {isFreeStyle && <Check className="w-3.5 h-3.5 text-[#227B52]" />}
                              </div>
                              <span className="text-[10px] text-[#7A7592] mt-0.5 block font-mono">
                                Stopwatch (00:00+)
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* Word Limit Mode Option: Standard Word Limit vs Free Words */}
                        <div>
                          <label className="text-xs font-bold text-[#7A7592] block mb-1.5">
                            Word Limit Mode
                          </label>
                          <div className="grid grid-cols-2 gap-3">
                            <button
                              type="button"
                              onClick={() => setIsFreeWords(false)}
                              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                                !isFreeWords
                                  ? 'bg-[#E6E0FF]/60 border-[#6F7BF7] ring-2 ring-[#6F7BF7]/20 shadow-xs'
                                  : 'bg-white border-[#E6E0FF] hover:bg-[#F7F5FC]'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-xs text-[#3B3556]">Standard Word Limit</span>
                                {!isFreeWords && <Check className="w-3.5 h-3.5 text-[#6F7BF7]" />}
                              </div>
                              <span className="text-[10px] text-[#7A7592] mt-0.5 block font-mono">
                                {marks === 10 ? '400–420 Words' : '600–620 Words'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setIsFreeWords(true)}
                              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                                isFreeWords
                                  ? 'bg-[#D8F3E6] border-[#4CC38A] ring-2 ring-[#4CC38A]/20 shadow-xs'
                                  : 'bg-white border-[#E6E0FF] hover:bg-[#F7F5FC]'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-xs text-[#227B52] flex items-center gap-1">
                                  <span>📝 Free Words</span>
                                </span>
                                {isFreeWords && <Check className="w-3.5 h-3.5 text-[#227B52]" />}
                              </div>
                              <span className="text-[10px] text-[#7A7592] mt-0.5 block font-mono">
                                No Min &amp; Max Word Limit
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* Syllabus Classification */}
                        <div>
                          <label className="text-xs font-bold text-[#7A7592] block mb-1.5">
                            Syllabus Classification
                          </label>
                          <select
                            value={customTag}
                            onChange={(e) => setCustomTag(e.target.value)}
                            className="w-full bg-[#FFFDF8] border border-[#E6E0FF] text-[#3B3556] text-xs sm:text-sm rounded-2xl px-3.5 py-3 focus:outline-none focus:ring-2 focus:ring-[#6F7BF7]/30 focus:border-[#6F7BF7] transition-all font-semibold"
                          >
                            <option value="ESI">Economic and Social Issues (ESI)</option>
                            <option value="FM">Finance and Management (FM)</option>
                            <option value="English Writing Skills">English Writing Skills</option>
                            <option value="Essay">Essay Practice</option>
                            <option value="Current Affairs">Current Affairs Integration</option>
                          </select>
                        </div>

                        {/* Study Desk Live Selection Summary Row */}
                        <StudyDeskOptionSummary
                          marks={marks}
                          isFreeStyle={isFreeStyle}
                          isFreeWords={isFreeWords}
                          customTag={customTag}
                        />
                      </div>

                      {/* STEP 3: BEGIN (Sticky Note Advice + Primary Button) */}
                      <div className="space-y-4 pt-2 border-t border-[#F1EDF7]">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-[#E6E0FF] text-[#6F7BF7] font-bold text-xs flex items-center justify-center font-mono">
                            3
                          </div>
                          <span className="font-bold text-sm text-[#3B3556] font-display">
                            Begin Examination
                          </span>
                        </div>

                        {/* Soft Butter-Yellow Sticky Note with folded corner feel */}
                        <div className="sd-exam-sticky-note bg-[#FFF1B8]/80 border border-[#FFD269]/50 rounded-2xl p-4 text-xs text-[#3B3556] relative leading-relaxed shadow-2xs">
                          <span className="font-bold">Exam Mode Note:</span> Clicking "Initialize Examination Terminal" starts the countdown timer and immerses you in the full-screen terminal. Your keystrokes and answers are autosaved continually every 5 seconds.
                        </div>

                        {/* Submit Button (Sticky Action Bar on Mobile in Study Desk UI) */}
                        <div className="sd-mobile-sticky-launch">
                          <button
                            type="submit"
                            className="sd-launch-btn w-full bg-[#6F7BF7] hover:bg-[#5E6CE6] text-white font-bold font-display py-3.5 px-6 rounded-2xl clay-button text-sm sm:text-base flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 shadow-md"
                          >
                            <Play className="w-4 h-4 fill-current" />
                            <span>Initialize Examination Terminal</span>
                          </button>
                        </div>
                      </div>

                    </form>
                  </div>
                )}
              </div>

              {/* RIGHT: STUDY PLANNER & 7. RANKS & 9. MY CORNER PROFILE & 10. PINBOARD */}
              <div className="min-w-0 space-y-6">
                
                {/* Study Desk Planner (Today's plan, Week trail, Subject shelf) */}
                <StudyDeskPlannerPanel
                  quests={dailyQuests}
                  onTriggerQuest={handleTriggerQuest}
                  weekData={weekData}
                  userAttempts={countedUserAttempts}
                />

                {/* 7. RANKS PROGRESSION CARD */}
                <RankCard rankInfo={rankInfo} countedCount={totalWritten} />

                {/* 9. MY CORNER (Profile card with avatar sticker & expandable stats) */}
                <div className="bg-white rounded-3xl p-5 clay-card border border-[#E6E0FF]/60 space-y-4">
                  <div className="flex items-center gap-3 border-b border-[#F1EDF7] pb-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-[#E6E0FF] text-[#6F7BF7] font-display font-bold text-xl flex items-center justify-center sticker-badge -rotate-2 shrink-0">
                      {currentUser.name ? currentUser.name[0].toUpperCase() : 'U'}
                    </div>
                    <div className="truncate">
                      <h4 className="font-bold text-sm text-[#3B3556] truncate font-display">
                        {currentUser.name}
                      </h4>
                      <span className="text-[10px] text-[#7A7592] font-mono block">
                        ID: {currentUser.username}
                      </span>
                    </div>
                  </div>

                  {/* Two Pastel Bubbles */}
                  <div className="grid grid-cols-2 gap-3 text-center">
                    <div className="bg-[#FFE3D3] p-3 rounded-2xl border border-[#FFD2C0]">
                      <span className="text-[10px] font-bold uppercase text-[#7A7592] block font-mono">Streak</span>
                      <span className="text-base font-black text-[#FF8E72] block mt-0.5">
                        {currentStreak} Days
                      </span>
                    </div>

                    <div className="bg-[#DCEBFF] p-3 rounded-2xl border border-[#CCE0FC]">
                      <span className="text-[10px] font-bold uppercase text-[#7A7592] block font-mono">Answers</span>
                      <span className="text-base font-black text-[#6F7BF7] block mt-0.5">
                        {totalWritten} Scripts
                      </span>
                    </div>
                  </div>

                  {/* Expandable "More stats" row */}
                  <div className="pt-2 border-t border-[#F1EDF7]">
                    <button
                      type="button"
                      onClick={() => setIsMoreStatsExpanded(!isMoreStatsExpanded)}
                      className="w-full flex items-center justify-between text-xs font-bold text-[#7A7592] hover:text-[#3B3556] py-1 cursor-pointer transition-colors"
                    >
                      <span>More Practice Stats</span>
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isMoreStatsExpanded ? 'rotate-180' : ''}`} />
                    </button>

                    {isMoreStatsExpanded && (
                      <div className="mt-2.5 pt-2 border-t border-[#F1EDF7] space-y-2 text-xs text-[#7A7592] animate-in fade-in duration-150">
                        <div className="flex justify-between sd-hide-when-active">
                          <span>Average Speed:</span>
                          <span className="font-bold text-[#3B3556]">
                            {totalWritten > 0 
                              ? `${Math.round(countedUserAttempts.reduce((sum, a) => sum + (a.wpm || 0), 0) / totalWritten)} WPM` 
                              : '0 WPM'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Average Answer Words:</span>
                          <span className="font-bold text-[#3B3556]">{avgWords} words</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Average Writing Time:</span>
                          <span className="font-bold text-[#3B3556]">{formatSeconds(avgTimeSeconds)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* 10. PINBOARD (Latest 2 notices styled as pinned sticky notes) */}
                <div className="bg-white rounded-3xl p-5 clay-card border border-[#E6E0FF]/60 space-y-3.5">
                  <div className="flex items-center justify-between border-b border-[#F1EDF7] pb-2.5">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-[#3B3556] font-display flex items-center gap-1.5">
                      <span>📌</span> Pinboard & Updates
                    </h4>
                    <button
                      type="button"
                      onClick={() => handleTabChange('announcements')}
                      className="text-[11px] font-bold text-[#6F7BF7] hover:underline cursor-pointer"
                    >
                      See all ({announcements.length})
                    </button>
                  </div>

                  {announcements.length === 0 ? (
                    <p className="text-xs text-[#7A7592] italic py-2">No active bulletin notices.</p>
                  ) : (
                    <div className="space-y-3">
                      {announcements.slice(0, 2).map((ann, idx) => {
                        const tilts = ['-rotate-1', 'rotate-1'];
                        const tilt = tilts[idx % tilts.length];
                        const isCritical = ann.tag?.toLowerCase() === 'critical' || ann.isImportant;

                        return (
                          <div
                            key={ann.id}
                            className={`p-3.5 rounded-2xl border transition-all ${tilt} ${
                              isCritical 
                                ? 'bg-[#FFDCE5]/80 border-[#FF8E72]/40 text-[#3B3556]'
                                : 'bg-[#FFFDF8] border-[#E6E0FF] text-[#3B3556]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full font-mono uppercase ${
                                isCritical ? 'bg-[#FF8E72] text-white' : 'bg-[#E6E0FF] text-[#6F7BF7]'
                              }`}>
                                {ann.tag || 'Notice'}
                              </span>
                              <span className="text-[10px] text-[#7A7592] font-mono">
                                {new Date(ann.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                              </span>
                            </div>
                            <h5 className="font-bold text-xs text-[#3B3556] line-clamp-1">{ann.title}</h5>
                            <p className="text-[11px] text-[#7A7592] line-clamp-2 mt-0.5 leading-relaxed">
                              {ann.content}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

              </div>

            </div>

          </div>
        )}

        {/* TAB: TEST SERIES (PHASE II CURRICULUM & TESTS) */}
        {activeTab === 'test-series' && (
          <StudentTestSeries
            userId={currentUser.id}
            userName={currentUser.name}
            onLaunchMCQ={onLaunchMCQ || (() => {})}
            onLaunchDescriptive={onLaunchDescriptive || (() => {})}
          />
        )}

        {/* TAB 2: ATTEMPT HISTORY */}
        {activeTab === 'history' && (
          <div className="bg-white rounded-3xl p-5 sm:p-7 clay-card border border-[#E6E0FF]/60 space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#F1EDF7] pb-4">
              <div>
                <h3 className="text-lg font-bold font-display text-[#3B3556] flex items-center gap-2">
                  <History className="w-5 h-5 text-[#6F7BF7]" />
                  Candidate Attempt Transcripts
                </h3>
                <p className="text-xs text-[#7A7592] mt-0.5">
                  Browse, review raw scripts, audit précis lifted text, or download official PDF/DOCX transcripts.
                </p>
              </div>

              {/* CSV Export Button */}
              <button
                onClick={handleExportCSV}
                className="bg-[#4CC38A] hover:bg-[#3fb079] text-white text-xs font-bold px-4 py-2 rounded-2xl shadow-xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shrink-0"
              >
                <FileSpreadsheet className="w-4 h-4" /> Export CSV Log
              </button>
            </div>

            {/* Search and Filters Bar */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-[#7A7592] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by keywords..."
                  className="w-full bg-[#FFFDF8] border border-[#E6E0FF] pl-9 pr-3 py-2 text-xs rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#6F7BF7]/30 text-[#3B3556]"
                />
              </div>

              <select
                value={filterTag}
                onChange={(e) => setFilterTag(e.target.value)}
                className="bg-[#FFFDF8] border border-[#E6E0FF] px-3 py-2 text-xs rounded-2xl focus:outline-none text-[#3B3556]"
              >
                <option value="all">All Tags</option>
                <option value="ESI">ESI Section</option>
                <option value="FM">FM Section</option>
                <option value="English Writing Skills">English Writing Skills</option>
                <option value="Essay">Essay Practice</option>
                <option value="Precis">Précis Writing</option>
                <option value="Current Affairs">Current Affairs</option>
              </select>

              <select
                value={filterMarks}
                onChange={(e) => setFilterMarks(e.target.value)}
                className="bg-[#FFFDF8] border border-[#E6E0FF] px-3 py-2 text-xs rounded-2xl focus:outline-none text-[#3B3556]"
              >
                <option value="all">All Marks</option>
                <option value="10">10 Marks</option>
                <option value="15">15 Marks</option>
                <option value="30">30 Marks (Précis)</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-[#FFFDF8] border border-[#E6E0FF] px-3 py-2 text-xs rounded-2xl focus:outline-none text-[#3B3556]"
              >
                <option value="date-desc">Newest First</option>
                <option value="date-asc">Oldest First</option>
                <option value="words-desc">Highest Words</option>
                <option value="time-desc">Longest Duration</option>
              </select>
            </div>

            {/* Table */}
            {filteredAttempts.length === 0 ? (
              <div className="p-12 text-center text-[#7A7592] space-y-2">
                <InkyMascot mood="sleepy" size="md" className="mx-auto" />
                <h4 className="font-bold text-sm text-[#3B3556]">No Descriptive Attempts Found</h4>
                <p className="text-xs text-[#7A7592] max-w-sm mx-auto">
                  Complete a practice session to start building your transcript history.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-[#F1EDF7]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F7F5FC] text-[#7A7592] font-mono uppercase text-[11px] font-bold">
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Question Prompt</th>
                      <th className="py-3 px-4">Marks</th>
                      <th className="py-3 px-4">Words</th>
                      <th className="py-3 px-4">Duration</th>
                      <th className="py-3 px-4">Speed</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EDF7]">
                    {filteredAttempts.map((att) => {
                      const isPrecis = att.attemptType === 'precis' || (att.tag && att.tag.toLowerCase().includes('precis'));
                      const wordLimit = isPrecis
                        ? (att.precisTargetWords || 200)
                        : (att.marks === 10 ? 400 : 600);

                      const formattedDate = new Date(att.submittedAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      });

                      return (
                        <tr key={att.id} className="hover:bg-[#FFFDF8] transition-colors">
                          <td className="py-3.5 px-4 font-semibold text-[#7A7592] whitespace-nowrap">
                            {formattedDate}
                          </td>
                          <td className="py-3.5 px-4 max-w-xs sm:max-w-md">
                            <div className="font-bold text-[#3B3556] truncate" title={att.question}>
                              {att.question}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold font-mono uppercase ${
                                isPrecis ? 'bg-[#FFF1B8] text-[#3B3556]' : 'bg-[#E6E0FF] text-[#6F7BF7]'
                              }`}>
                                {att.tag || 'ESI'}
                              </span>
                              {att.testId && (
                                <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] px-2 py-0.5 rounded-full font-bold font-mono uppercase">
                                  Test Series
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-bold text-[#3B3556] whitespace-nowrap">
                            {att.marks}M
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap font-mono font-bold text-[#3B3556]">
                            {att.wordCount} words
                          </td>
                          <td className="py-3.5 px-4 text-[#7A7592] font-mono whitespace-nowrap">
                            {formatSeconds(att.timeTakenSeconds)}
                          </td>
                          <td className="py-3.5 px-4 text-[#7A7592] font-mono whitespace-nowrap">
                            {att.wpm ? `${att.wpm} WPM` : '—'}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              {(isPrecis || att.passageText) && (
                                <button
                                  onClick={() => setActivePrecisAttemptForModal(att)}
                                  className="bg-[#FFF1B8] text-[#3B3556] font-bold px-2 py-1 rounded-xl text-[11px] cursor-pointer"
                                  title="Audit précis lifted text score"
                                >
                                  Audit
                                </button>
                              )}
                              <button
                                onClick={() => setViewingScriptAttempt(att)}
                                className="bg-[#F7F5FC] text-[#3B3556] font-bold px-2 py-1 rounded-xl text-[11px] cursor-pointer"
                                title="View candidate raw unformatted script"
                              >
                                View
                              </button>
                              <button
                                onClick={() => generateAttemptPDF(att, pdfStyle)}
                                className="bg-[#DCEBFF] text-[#6F7BF7] font-bold px-2 py-1 rounded-xl text-[11px] cursor-pointer"
                                title="Download PDF"
                              >
                                PDF
                              </button>
                              <button
                                onClick={() => generateAttemptDOCX(att)}
                                className="bg-[#D8F3E6] text-[#227B52] font-bold px-2 py-1 rounded-xl text-[11px] cursor-pointer"
                                title="Download Word DOCX"
                              >
                                DOCX
                              </button>
                              <button
                                onClick={() => {
                                  if (confirm("Delete this practice transcript?")) {
                                    onDeleteAttempt(att.id);
                                  }
                                }}
                                className="text-[#7A7592] hover:text-[#FF8E72] p-1 rounded-lg cursor-pointer"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PERFORMANCE ANALYTICS */}
        {activeTab === 'analytics' && (
          <div className="bg-white rounded-3xl p-5 sm:p-7 clay-card border border-[#E6E0FF]/60 space-y-6">
            <AnalyticsView userAttempts={userAttempts} />
          </div>
        )}

        {/* TAB 4: SYLLABUS MATRIX */}
        {activeTab === 'syllabus' && (
          <div className="bg-white rounded-3xl p-5 sm:p-7 clay-card border border-[#E6E0FF]/60 space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#F1EDF7] pb-4">
              <div>
                <h3 className="text-lg font-bold font-display text-[#3B3556] flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[#6F7BF7]" />
                  RBI Grade B Phase II Syllabus Coverage Matrix
                </h3>
                <p className="text-xs text-[#7A7592] mt-0.5">
                  Track your practice against core syllabus benchmarks.
                </p>
              </div>

              {/* Progress pill */}
              <div className="bg-[#D8F3E6] text-[#227B52] px-4 py-2 rounded-2xl font-bold text-xs sticker-badge">
                {(() => {
                  const coveredCount = SYLLABUS_TOPICS.filter(topic => 
                    userAttempts.some(att => topic.keywords.some(kw => att.question.toLowerCase().includes(kw)))
                  ).length;
                  const pct = Math.round((coveredCount / SYLLABUS_TOPICS.length) * 100);
                  return `${coveredCount} / ${SYLLABUS_TOPICS.length} Covered (${pct}%)`;
                })()}
              </div>
            </div>

            {/* Grid of ESI and FM topics */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Paper I: ESI */}
              <div className="space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-[#6F7BF7] font-mono">
                  Paper I: Economic & Social Issues (ESI)
                </h4>
                <div className="space-y-2.5">
                  {SYLLABUS_TOPICS.filter(t => t.category === 'ESI').map(topic => {
                    const matches = userAttempts.filter(att => 
                      topic.keywords.some(kw => att.question.toLowerCase().includes(kw))
                    );
                    const isCovered = matches.length > 0;

                    return (
                      <div
                        key={topic.id}
                        className={`p-3.5 rounded-2xl border transition-all ${
                          isCovered
                            ? 'bg-[#D8F3E6]/50 border-[#4CC38A]/40'
                            : 'bg-[#FFFDF8] border-[#E6E0FF]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-[#3B3556]">{topic.name}</span>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full font-mono ${
                            isCovered ? 'bg-[#4CC38A] text-white' : 'bg-[#E6E0FF] text-[#7A7592]'
                          }`}>
                            {isCovered ? `${matches.length} Scripts` : 'Pending'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#7A7592] mt-1 leading-snug">
                          {topic.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Paper II: FM */}
              <div className="space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-[#FF8E72] font-mono">
                  Paper II: Finance & Management (FM)
                </h4>
                <div className="space-y-2.5">
                  {SYLLABUS_TOPICS.filter(t => t.category === 'FM').map(topic => {
                    const matches = userAttempts.filter(att => 
                      topic.keywords.some(kw => att.question.toLowerCase().includes(kw))
                    );
                    const isCovered = matches.length > 0;

                    return (
                      <div
                        key={topic.id}
                        className={`p-3.5 rounded-2xl border transition-all ${
                          isCovered
                            ? 'bg-[#D8F3E6]/50 border-[#4CC38A]/40'
                            : 'bg-[#FFFDF8] border-[#E6E0FF]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-[#3B3556]">{topic.name}</span>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full font-mono ${
                            isCovered ? 'bg-[#4CC38A] text-white' : 'bg-[#E6E0FF] text-[#7A7592]'
                          }`}>
                            {isCovered ? `${matches.length} Scripts` : 'Pending'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#7A7592] mt-1 leading-snug">
                          {topic.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: ANNOUNCEMENTS */}
        {activeTab === 'announcements' && (
          <div className="bg-white rounded-3xl p-5 sm:p-7 clay-card border border-[#E6E0FF]/60 space-y-6">
            <div className="flex items-center justify-between border-b border-[#F1EDF7] pb-4">
              <div>
                <h3 className="text-lg font-bold font-display text-[#3B3556] flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-[#6F7BF7]" />
                  Announcements & Platform Updates
                </h3>
                <p className="text-xs text-[#7A7592] mt-0.5">
                  Official notices, regulatory syllabus updates, and system alerts.
                </p>
              </div>
              <span className="text-xs font-mono font-bold bg-[#E6E0FF] text-[#6F7BF7] px-3 py-1 rounded-full">
                {announcements.length} Bulletins
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {announcements.map((ann, idx) => {
                const tilts = ['-rotate-1', 'rotate-1', 'rotate-0'];
                const tilt = tilts[idx % tilts.length];
                const isCritical = ann.tag?.toLowerCase() === 'critical' || ann.isImportant;

                return (
                  <div
                    key={ann.id}
                    className={`p-5 rounded-3xl border clay-card-sm transition-all ${tilt} ${
                      isCritical
                        ? 'bg-[#FFDCE5]/70 border-[#FF8E72]/40'
                        : 'bg-[#FFFDF8] border-[#E6E0FF]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full font-mono uppercase ${
                        isCritical ? 'bg-[#FF8E72] text-white' : 'bg-[#E6E0FF] text-[#6F7BF7]'
                      }`}>
                        {ann.tag || 'Notice'}
                      </span>
                      <span className="text-xs text-[#7A7592] font-mono">
                        {new Date(ann.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-[#3B3556] font-display">{ann.title}</h4>
                    <p className="text-xs text-[#7A7592] mt-2 leading-relaxed whitespace-pre-line">
                      {ann.content}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 6: PROFILE STATS */}
        {activeTab === 'profile' && (
          <div className="bg-white rounded-3xl p-5 sm:p-7 clay-card border border-[#E6E0FF]/60 space-y-6">
            <div className="flex items-center gap-4 border-b border-[#F1EDF7] pb-5">
              <div className="w-16 h-16 rounded-3xl bg-[#E6E0FF] text-[#6F7BF7] font-display font-bold text-2xl flex items-center justify-center sticker-badge -rotate-2 shrink-0">
                {currentUser.name ? currentUser.name[0].toUpperCase() : 'U'}
              </div>
              <div>
                <h3 className="text-xl font-bold font-display text-[#3B3556]">{currentUser.name}</h3>
                <span className="text-xs text-[#7A7592] font-mono">Enrollment ID: {currentUser.username}</span>
                <div className="flex items-center gap-2 mt-1">
                  <span className="bg-[#D8F3E6] text-[#227B52] text-[10px] font-bold px-2 py-0.5 rounded-full font-mono uppercase">
                    Status: Active
                  </span>
                  <span className="bg-[#E6E0FF] text-[#6F7BF7] text-[10px] font-bold px-2 py-0.5 rounded-full font-mono">
                    Tier {rankInfo.level}: {rankInfo.title}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="bg-[#FFE3D3] p-4 rounded-2xl border border-[#FFD2C0] text-center">
                <span className="text-xs font-bold text-[#7A7592] block font-mono">Practice Streak</span>
                <span className="text-2xl font-black text-[#FF8E72] block mt-1">
                  {currentStreak} Days
                </span>
              </div>

              <div className="bg-[#DCEBFF] p-4 rounded-2xl border border-[#CCE0FC] text-center">
                <span className="text-xs font-bold text-[#7A7592] block font-mono">Counted Scripts</span>
                <span className="text-2xl font-black text-[#6F7BF7] block mt-1">
                  {totalWritten} Answers
                </span>
              </div>

              <div className="bg-[#D8F3E6] p-4 rounded-2xl border border-[#4CC38A]/40 text-center">
                <span className="text-xs font-bold text-[#7A7592] block font-mono">Average Length</span>
                <span className="text-2xl font-black text-[#227B52] block mt-1">
                  {avgWords} Words
                </span>
              </div>
            </div>

            <div className="p-4 bg-[#F7F5FC] rounded-2xl border border-[#E6E0FF] space-y-2 text-xs text-[#7A7592]">
              <div className="flex justify-between">
                <span>Average Writing Speed:</span>
                <span className="font-bold text-[#3B3556]">
                  {totalWritten > 0 
                    ? `${Math.round(countedUserAttempts.reduce((sum, a) => sum + (a.wpm || 0), 0) / totalWritten)} WPM` 
                    : '0 WPM'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Average Session Duration:</span>
                <span className="font-bold text-[#3B3556]">{formatSeconds(avgTimeSeconds)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shortest Answer Length:</span>
                <span className="font-bold text-[#3B3556]">{shortestWordCount} words</span>
              </div>
              <div className="flex justify-between">
                <span>Longest Answer Length:</span>
                <span className="font-bold text-[#3B3556]">{longestWordCount} words</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: RBI AI EVALUATION PORTAL */}
        {activeTab === 'ai-evaluation' && isAiEvalAllowed && (
          <AiEvaluationUserTab currentUser={currentUser} attempts={attempts} />
        )}

      </main>

      {/* 11. COMPACT, CENTERED FOOTER */}
      <footer className="bg-white/90 border-t border-[#F1EDF7] py-6 px-4 text-center text-xs text-[#7A7592] z-10">
        <div className="max-w-4xl mx-auto space-y-2.5">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => openLegal('disclaimer')}
              className="hover:text-[#3B3556] underline cursor-pointer"
            >
              Non-Affiliation Disclaimer
            </button>
            <span>·</span>
            <button
              onClick={() => openLegal('terms')}
              className="hover:text-[#3B3556] underline cursor-pointer"
            >
              Terms of Use
            </button>
            <span>·</span>
            <button
              onClick={() => openLegal('privacy')}
              className="hover:text-[#3B3556] underline cursor-pointer"
            >
              Privacy Policy
            </button>
            <span>·</span>
            <button
              onClick={() => openLegal('contact')}
              className="hover:text-[#3B3556] underline cursor-pointer"
            >
              Contact Support
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px]">
            <span className="bg-[#F7F5FC] px-2.5 py-0.5 rounded-full border border-[#E6E0FF]">
              100% Unofficial & Educational
            </span>
            <span>·</span>
            <span>
              lets crack it together{' '}
              <a 
                href="https://telegram.dog/precious_sou1" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-[#6F7BF7] font-semibold hover:underline"
              >
                @Aksofnight
              </a>
            </span>
          </div>
        </div>
      </footer>

      {/* MOBILE FIXED FLOATING BOTTOM NAVIGATION BAR */}
      <div className="md:hidden fixed bottom-3 left-3 right-3 z-40">
        <nav className="bg-white/95 backdrop-blur-md border border-[#E6E0FF] rounded-3xl p-1.5 shadow-xl flex items-center justify-around text-center">
          <button
            onClick={() => handleTabChange('practice')}
            className={`flex flex-col items-center py-1 px-3 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'practice' ? 'text-[#6F7BF7] font-black' : 'text-[#7A7592]'
            }`}
          >
            <Play className="w-4 h-4 fill-current" />
            <span className="text-[10px] font-bold mt-0.5">Practice</span>
          </button>

          <button
            onClick={() => handleTabChange('history')}
            className={`flex flex-col items-center py-1 px-3 rounded-2xl transition-all cursor-pointer relative ${
              activeTab === 'history' ? 'text-[#6F7BF7] font-black' : 'text-[#7A7592]'
            }`}
          >
            <History className="w-4 h-4" />
            <span className="text-[10px] font-bold mt-0.5">History</span>
            {totalWritten > 0 && (
              <span className="absolute top-0 right-2 w-3.5 h-3.5 bg-[#6F7BF7] text-white rounded-full text-[9px] font-bold flex items-center justify-center">
                {totalWritten > 99 ? '99+' : totalWritten}
              </span>
            )}
          </button>

          {/* Raised Center "Write" Button */}
          <button
            onClick={() => {
              setActiveTab('practice');
              try {
                const el = document.getElementById('practice-card');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              } catch {}
            }}
            className="w-12 h-12 -mt-5 rounded-full bg-[#6F7BF7] text-white flex items-center justify-center sticker-badge shadow-lg active:scale-95 cursor-pointer"
            aria-label="Write an answer now"
          >
            <Play className="w-5 h-5 fill-white ml-0.5" />
          </button>

          <button
            onClick={() => handleTabChange('analytics')}
            className={`flex flex-col items-center py-1 px-3 rounded-2xl transition-all cursor-pointer ${
              activeTab === 'analytics' ? 'text-[#6F7BF7] font-black' : 'text-[#7A7592]'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span className="text-[10px] font-bold mt-0.5">Analytics</span>
          </button>

          <button
            onClick={() => setIsMobileMoreOpen(true)}
            className="flex flex-col items-center py-1 px-3 rounded-2xl transition-all text-[#7A7592] hover:text-[#3B3556] cursor-pointer"
          >
            <Menu className="w-4 h-4" />
            <span className="text-[10px] font-bold mt-0.5">More</span>
          </button>
        </nav>
      </div>

      {/* MOBILE "MORE" BOTTOM SHEET */}
      {isMobileMoreOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end justify-center md:hidden animate-in fade-in duration-150">
          <div className="bg-white rounded-t-3xl w-full p-6 space-y-4 shadow-2xl border-t border-[#E6E0FF] animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between border-b border-[#F1EDF7] pb-3">
              <h4 className="font-bold text-sm text-[#3B3556] font-display">More Destinations</h4>
              <button
                onClick={() => setIsMobileMoreOpen(false)}
                className="p-1 rounded-full text-[#7A7592] hover:bg-[#F7F5FC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {isAiEvalAllowed && (
                <button
                  onClick={() => {
                    handleTabChange('ai-evaluation');
                    setIsMobileMoreOpen(false);
                  }}
                  className="w-full p-3 rounded-2xl bg-[#E6E0FF]/60 hover:bg-[#E6E0FF] text-left font-bold text-xs text-[#3B3556] flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#6F7BF7]" /> AI Evaluation (RBI)
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#7A7592]" />
                </button>
              )}

              <button
                onClick={() => {
                  handleTabChange('test-series');
                  setIsMobileMoreOpen(false);
                }}
                className="w-full p-3 rounded-2xl bg-[#F7F5FC] hover:bg-[#E6E0FF]/50 text-left font-bold text-xs text-[#3B3556] flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#6F7BF7]" /> Test Series
                </span>
                <ChevronRight className="w-4 h-4 text-[#7A7592]" />
              </button>

              <button
                onClick={() => {
                  handleTabChange('syllabus');
                  setIsMobileMoreOpen(false);
                }}
                className="w-full p-3 rounded-2xl bg-[#F7F5FC] hover:bg-[#E6E0FF]/50 text-left font-bold text-xs text-[#3B3556] flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#6F7BF7]" /> Syllabus Matrix
                </span>
                <ChevronRight className="w-4 h-4 text-[#7A7592]" />
              </button>

              <button
                onClick={() => {
                  handleTabChange('announcements');
                  setIsMobileMoreOpen(false);
                }}
                className="w-full p-3 rounded-2xl bg-[#F7F5FC] hover:bg-[#E6E0FF]/50 text-left font-bold text-xs text-[#3B3556] flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-[#6F7BF7]" /> Announcements & Updates
                </span>
                <ChevronRight className="w-4 h-4 text-[#7A7592]" />
              </button>

              <button
                onClick={() => {
                  handleTabChange('profile');
                  setIsMobileMoreOpen(false);
                }}
                className="w-full p-3 rounded-2xl bg-[#F7F5FC] hover:bg-[#E6E0FF]/50 text-left font-bold text-xs text-[#3B3556] flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <User className="w-4 h-4 text-[#6F7BF7]" /> Profile & Activity
                </span>
                <ChevronRight className="w-4 h-4 text-[#7A7592]" />
              </button>

              <button
                onClick={() => {
                  setIsMobileMoreOpen(false);
                  onLogout();
                }}
                className="w-full p-3 rounded-2xl bg-[#FFDCE5]/60 hover:bg-[#FFDCE5] text-left font-bold text-xs text-[#FF8E72] flex items-center gap-2 mt-2"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Raw Candidate Script Modal */}
      {viewingScriptAttempt && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full border border-[#E6E0FF] max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in duration-150">
            <div className="bg-[#3B3556] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#6F7BF7]" />
                <h3 className="font-bold text-base font-display">Submitted Practice Script</h3>
              </div>
              <button
                onClick={() => setViewingScriptAttempt(null)}
                className="text-white/70 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="bg-[#F7F5FC] p-3 rounded-2xl border border-[#E6E0FF] text-xs">
                <span className="font-bold block text-[#3B3556]">Prompt:</span>
                <p className="text-[#7A7592] mt-0.5">{viewingScriptAttempt.question}</p>
                <span className="text-[10px] text-[#7A7592] font-mono block mt-1">
                  {viewingScriptAttempt.wordCount} words • {formatSeconds(viewingScriptAttempt.timeTakenSeconds)}
                </span>
              </div>

              <div className="bg-white border border-[#E6E0FF] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap select-text font-sans">
                {viewingScriptAttempt.answer || '(No text recorded)'}
              </div>
            </div>

            <div className="bg-[#F7F5FC] border-t border-[#F1EDF7] p-4 flex items-center justify-between">
              <button
                onClick={handleCopyScriptText}
                className="bg-[#E6E0FF] hover:bg-[#D9D1FC] text-[#3B3556] font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 transition-colors"
              >
                <Copy className="w-3.5 h-3.5" /> {copiedScriptText ? 'Copied!' : 'Copy Script Text'}
              </button>
              <button
                onClick={() => setViewingScriptAttempt(null)}
                className="bg-[#3B3556] hover:bg-slate-900 text-white font-bold text-xs px-5 py-2 rounded-xl"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}



      {/* Legal & Compliance Modal */}
      <LegalPoliciesModal
        isOpen={isLegalModalOpen}
        onClose={() => setIsLegalModalOpen(false)}
        initialTab={legalTab}
      />

      {/* Précis Evaluation & Master Prompt Modal */}
      {activePrecisAttemptForModal && (
        <PrecisEvaluationModal
          isOpen={!!activePrecisAttemptForModal}
          onClose={() => setActivePrecisAttemptForModal(null)}
          attempt={activePrecisAttemptForModal}
        />
      )}

      {/* Candidate Important Notice Alert Dialog */}
      <ImportantNoticePopup currentUser={currentUser} />

      {/* Invisible Last Login Tracker */}
      <LastLoginTracker currentUser={currentUser} />
      <PeerGroupPopup currentUser={currentUser} />
    </div>
  );
}
