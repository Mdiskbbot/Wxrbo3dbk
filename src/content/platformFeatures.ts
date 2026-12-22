/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const LAST_UPDATED = 'December 16, 2026';

export interface PlatformAudienceCard {
  id: string;
  title: string;
  description: string;
  accentHex: string;
}

export interface HowItWorksStep {
  stepNumber: number;
  title: string;
  description: string;
  accentHex: string;
  iconKey: 'account' | 'approval' | 'write' | 'review';
}

export interface GlanceSticker {
  id: string;
  label: string;
  sublabel: string;
  accentHex: string;
  iconKey: 'keyboard' | 'papers' | 'precis' | 'testseries' | 'aieval' | 'pdf';
}

export interface FeatureBullet {
  label: string;
  detail: string;
}

export interface FeatureGroup {
  id: string;
  title: string;
  summary: string;
  badgeText: string;
  accentHex: string;
  iconKey: 'terminal' | 'questions' | 'precis' | 'tests' | 'aieval' | 'exports' | 'analytics';
  items: FeatureBullet[];
  footnote?: string;
}

export interface QuickAnswerItem {
  id: string;
  question: string;
  answer: string;
}

export const PLATFORM_OVERVIEW = {
  eyebrow: "What's This Platform?",
  heading: 'A Dedicated Descriptive Writing & Test Space for RBI Grade B Phase II',
  paragraphs: [
    'Descripto Pro is an independent practice portal built specifically for RBI Grade B Phase II preparation—covering Paper I (Economic & Social Issues), Paper II (English Writing Skills & Précis), and Paper III (Finance & Management).',
    'Ordinary text editors offer spell-check, copy-paste, undo, and unlimited editing space that you will not get on exam day. Here, you type inside a focused computer-based testing (CBT) terminal with realistic time windows, strict keyboard discipline, live word tracking, and 5-second autosave—then review your progress with PDF exports, syllabus tracking, structured test series, and optional AI feedback.'
  ],
  audiences: [
    {
      id: 'phase2-aspirants',
      title: 'RBI Grade B Phase II Candidates',
      description: 'Build typing speed, structure, and strict word-limit control across ESI, FM, Essay, and Précis prompts.',
      accentHex: '#FFD93D'
    },
    {
      id: 'structured-learners',
      title: 'Self-Paced & Scheduled Test Takers',
      description: 'Switch seamlessly between curated preset banks, your own 500-character prompts, custom editorials, and course test series.',
      accentHex: '#4DB6A0'
    },
    {
      id: 'consistent-writers',
      title: 'Long-Term Habit Builders',
      description: 'Keep every script saved under your personal account with streaks, heatmaps, rank milestones, and printable PDFs.',
      accentHex: '#C9B8FF'
    }
  ] as PlatformAudienceCard[]
};

export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    stepNumber: 1,
    title: 'Create Your Account',
    description: 'Sign up from the Sign In / Create Account screen using your full name, chosen username, and password.',
    accentHex: '#FFF3B0',
    iconKey: 'account'
  },
  {
    stepNumber: 2,
    title: 'Manual Admin Approval',
    description: 'New candidate accounts stay pending until manually approved by the portal admin, then you can sign in anytime.',
    accentHex: '#C9B8FF',
    iconKey: 'approval'
  },
  {
    stepNumber: 3,
    title: 'Pick a Paper & Write',
    description: 'Choose a preset question, write your own prompt, upload a Précis passage, or open a Test Series module and type in the CBT terminal.',
    accentHex: '#4DB6A0',
    iconKey: 'write'
  },
  {
    stepNumber: 4,
    title: 'Export, Track & Review',
    description: 'Download Answer PDFs with red spelling highlights, inspect your syllabus coverage & streak, or run AI evaluation when enabled.',
    accentHex: '#4C9AFF',
    iconKey: 'review'
  }
];

export const GLANCE_STICKERS: GlanceSticker[] = [
  {
    id: 'cbt-rules',
    label: 'Strict CBT Keys',
    sublabel: 'Pure single-key typing',
    accentHex: '#FFD93D',
    iconKey: 'keyboard'
  },
  {
    id: 'all-papers',
    label: 'ESI · FM · English',
    sublabel: 'All Phase II papers',
    accentHex: '#4DB6A0',
    iconKey: 'papers'
  },
  {
    id: 'precis-mode',
    label: 'Précis 1/3 Rule',
    sublabel: 'Custom or library text',
    accentHex: '#C9B8FF',
    iconKey: 'precis'
  },
  {
    id: 'test-series',
    label: 'Test Series + MCQ',
    sublabel: 'Timed & scheduled',
    accentHex: '#4C9AFF',
    iconKey: 'testseries'
  },
  {
    id: 'ai-feedback',
    label: 'AI Rubric Check',
    sublabel: 'Admin-enabled feedback',
    accentHex: '#FF6B6B',
    iconKey: 'aieval'
  },
  {
    id: 'pdf-spell',
    label: 'PDF Spell Marks',
    sublabel: 'Red typo underlines',
    accentHex: '#FFF3B0',
    iconKey: 'pdf'
  }
];

export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    id: 'exam-terminal',
    title: 'The Exam Terminal',
    summary: 'Focused computer-based writing workspace modeled on RBI Grade B Phase II CBT constraints.',
    badgeText: 'Core Simulator',
    accentHex: '#FFD93D',
    iconKey: 'terminal',
    items: [
      {
        label: 'Standard Countdown or Free-Style Stopwatch',
        detail: '20 minutes for 10-mark questions and 30 minutes for 15-mark questions and Précis, or switch to Free Style to practice with an open count-up timer.'
      },
      {
        label: 'Live Word Counter & Flexible Word Modes',
        detail: 'Tracks 400 words (stops at 420) for 10 marks and 600 words (stops at 620) for 15 marks—or select Free Words when you want no minimum or maximum cap.'
      },
      {
        label: 'Strict Keyboard Discipline',
        detail: 'Blocks copy, paste, cut, drag-and-drop, right-click, text selection, Select All, Undo/Redo, whole-word delete, double spaces, and blank lines so every keystroke builds real exam fluency.'
      },
      {
        label: 'Full-Screen & Exam Hall Audio',
        detail: 'Optional full-screen exam lock and a toggleable background Exam Sound ambience player with volume controls.'
      },
      {
        label: '5-Second Autosave, Resume Draft & Shortcuts',
        detail: 'Drafts save continuously every 5 seconds and on window focus change, with one-click Resume Draft, Ctrl+Enter submission shortcut, and an Exit Terminal confirmation dialog.'
      }
    ]
  },
  {
    id: 'questions-setup',
    title: 'Questions & Practice Setup',
    summary: 'Flexible ways to choose what you write, set marks, and classify every script.',
    badgeText: 'Prompts & Tags',
    accentHex: '#4DB6A0',
    iconKey: 'questions',
    items: [
      {
        label: 'Preset Curated Question Bank',
        detail: 'Filter curated RBI Grade B prompts by subject chips (All Tags, ESI, FM, English, Essay, General) or search directly by keyword.'
      },
      {
        label: 'Surprise Me Picker',
        detail: 'Pick an unpracticed preset prompt in one click when you want an immediate writing drill without overthinking.'
      },
      {
        label: 'Custom Question Box (Up to 500 Characters)',
        detail: 'Type or paste any prompt of your own up to 500 characters for mock questions, coaching prompts, or current affairs topics.'
      },
      {
        label: 'Marks, Timing, Word Mode & Syllabus Tags',
        detail: 'Choose 10 Marks or 15 Marks, pick your timing & word-limit mode, and tag each answer under ESI, FM, English Writing Skills, Essay Practice, or Current Affairs Integration.'
      }
    ]
  },
  {
    id: 'precis-writing',
    title: 'Précis Writing (Paper II)',
    summary: 'Dedicated Paper II précis workflow with automated length targets and split reading layout.',
    badgeText: '30M · 30 Mins',
    accentHex: '#C9B8FF',
    iconKey: 'precis',
    items: [
      {
        label: 'Custom Passage or Curated Library',
        detail: 'Paste your own editorial or article up to 2,000 words (with built-in Clean Text and Trim to 2,000 Words helpers) or select from the Passage Library with topic, difficulty, and keyword filters.'
      },
      {
        label: 'Automatic 1/3 Target & ±10% Band',
        detail: 'Computes the exact one-third target word count and acceptable ±10% range automatically before you begin.'
      },
      {
        label: 'Dedicated 30-Minute Reading + Writing Window',
        detail: 'Inside the terminal, customize passage font size, line spacing, and panel height—plus side-by-side or tab switching on compact screens.'
      },
      {
        label: 'Combined Passage + Précis PDF',
        detail: 'Downloaded Answer PDFs include both the full source passage and your written précis together for clean offline revision.'
      }
    ]
  },
  {
    id: 'test-series',
    title: 'Test Series (Descriptive & MCQs)',
    summary: 'Chapter-wise courses combining timed descriptive papers and objective MCQ exams.',
    badgeText: 'Courses & Mock Sets',
    accentHex: '#4C9AFF',
    iconKey: 'tests',
    items: [
      {
        label: 'Course & Chapter Structure',
        detail: 'Browse published courses broken into organized chapters showing completion status across descriptive and objective tests.'
      },
      {
        label: 'Always-Open & Scheduled Go-Live Tests',
        detail: 'Supports on-demand tests as well as scheduled exams with live IST countdowns that stay locked until opening time.'
      },
      {
        label: 'Full Objective MCQ Interface',
        detail: 'Includes a navigable question palette, Mark for Review state, autosave, configurable negative marking, and post-test scorecards.'
      },
      {
        label: 'Rule-Controlled Answer & Explanation Review',
        detail: 'Detailed question papers, correct answers, and explanations unlock automatically according to each test’s configured review schedule.'
      }
    ]
  },
  {
    id: 'ai-evaluation',
    title: 'AI Diagnostic Evaluation',
    summary: 'Structured criteria scoring and script-level review unlocked by admin access.',
    badgeText: 'Admin-Enabled',
    accentHex: '#FF6B6B',
    iconKey: 'aieval',
    items: [
      {
        label: 'Access & Monthly Evaluation Quota',
        detail: 'Provisioned for approved candidates by the portal admin with a monthly evaluation allowance that resets on the 1st of each month (IST).'
      },
      {
        label: 'Multi-Criterion Marking in 0.25-Mark Steps',
        detail: 'Scores scripts across Content & Articulation, Answer Structure & Logical Flow, deterministic Word-Limit Adherence, Grammar & Professional Tone, and Value Adds.'
      },
      {
        label: 'Coverage, Fact & Language Audits',
        detail: 'Highlights addressed vs missed subparts, verifies factual claims quoting your exact sentences, suggests phrasing/grammar corrections, and recommends committees, reports, and data.'
      },
      {
        label: 'Model Answer Outline & Evaluated PDF Export',
        detail: 'Provides top strengths, priority improvements, an ideal 4–6 point structure outline, and downloads as a dedicated Evaluated PDF or plain-text report.'
      }
    ],
    footnote: 'Note: All AI scores and feedback are AI-generated and indicative for practice self-review only—not human evaluation or actual RBI Phase II marking.'
  },
  {
    id: 'pdfs-history',
    title: 'PDF Exports, Spell Marks & History',
    summary: 'Clean printable answer transcripts, typo highlighting, and searchable archives.',
    badgeText: 'Exports & Spelling',
    accentHex: '#FFF3B0',
    iconKey: 'exports',
    items: [
      {
        label: 'Verbatim Answer PDF Transcripts',
        detail: 'Exports your candidate name, word count, time taken, prompt, and exact unformatted answer text onto clean printable pages.'
      },
      {
        label: 'Red Spelling Underlines in Answer PDFs',
        detail: 'Checks English spelling when generating Answer PDFs and draws thin red underlines beneath misspelt words while recognizing RBI, banking, Indian, and government scheme terms.'
      },
      {
        label: 'DOCX & CSV Exports',
        detail: 'Download individual answers as Word (.docx) files or export your complete attempt summary log to CSV.'
      },
      {
        label: 'Searchable Attempt History & Précis Overlap Check',
        detail: 'Filter past scripts by keyword, subject tag, or marks (10M / 15M / 30M), inspect raw scripts anytime, and review Précis overlap audits.'
      }
    ]
  },
  {
    id: 'analytics-habits',
    title: 'Analytics, Syllabus & Habit Tools',
    summary: 'Visual feedback loops to keep your preparation balanced across papers and weeks.',
    badgeText: 'Tracking & Streaks',
    accentHex: '#4DB6A0',
    iconKey: 'analytics',
    items: [
      {
        label: 'Practice Analytics & Monthly Heatmap',
        detail: 'Review total answers, total words typed, study duration, average answer length, topic distribution, and day-by-day activity heatmaps.'
      },
      {
        label: 'ESI & FM Syllabus Coverage Matrix',
        detail: 'Automatically maps your attempted prompts against core Economic & Social Issues and Finance & Management syllabus themes.'
      },
      {
        label: 'Daily Goal Ring, Streaks & Week Trail',
        detail: 'Track your daily writing check-in, consecutive practice streak, gentle daily goals, and 7-day weekly progress ribbon.'
      },
      {
        label: 'Ranks Ladder & Pinboard Updates',
        detail: 'Progress through rank milestone tiers as your written answer count grows, and follow portal Announcements, Roadmap, and Updates.'
      }
    ]
  }
];

export const QUICK_ANSWERS: QuickAnswerItem[] = [
  {
    id: 'qa-accounts',
    question: 'How do candidate accounts and manual admin approval work?',
    answer:
      'Open the Sign In / Create Account screen and register with your full name, username, and password. New accounts stay pending until manually reviewed and approved by the portal admin. Once approved, sign in anytime to access the Practice Terminal, Test Series, saved drafts, and your personal script history.'
  },
  {
    id: 'qa-modes',
    question: 'Can I practice without strict time or word limits when starting out?',
    answer:
      'Yes. In Standard Descriptive setup you can switch Timing Mode to Free Style (open stopwatch instead of a 20- or 30-minute countdown) and switch Word Limit Mode to Free Words (removes the 400/600-word boundaries). Strict single-character keyboard rules stay active so you always build authentic typing habits.'
  },
  {
    id: 'qa-aieval',
    question: 'Is AI Evaluation included for everyone, and are scores official?',
    answer:
      'AI Evaluation is controlled by the portal admin and unlocked per account or for approved candidates with a monthly evaluation quota resetting on the 1st (IST). All scores, remarks, and Evaluated PDFs are AI-generated and indicative only—designed to guide revision rather than replace human examiners or represent real RBI marking.'
  },
  {
    id: 'qa-pdf-spell',
    question: 'How do spelling underlines in Answer PDFs handle RBI and Indian terms?',
    answer:
      'When you export an Answer PDF from the terminal or Attempt History, English words are checked against US & UK dictionaries plus a built-in allowlist covering RBI, SEBI, NABARD, banking acronyms, Indian terms, and government schemes. Only unrecognized words get a thin red underline on the exported PDF.'
  }
];
