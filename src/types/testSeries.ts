/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type SubjectTag = 'ESI' | 'FM' | 'English' | 'General';
export type TestType = 'descriptive' | 'mcq';
export type PublicationStatus = 'draft' | 'published' | 'archived';
export type ScheduleMode = 'always' | 'scheduled';
export type RevealAnswersMode = 'after_submit' | 'after_close';

export type ComputedLiveState = 'draft' | 'upcoming' | 'live' | 'closed' | 'archived';

export interface TestCourse {
  id: string;
  title: string;
  description: string; // max 300 chars
  coverImage?: string;
  subjectTag: SubjectTag;
  order: number;
  status: PublicationStatus;
  createdAt: string;
  updatedAt: string;
  totalTestsCount?: number;
  completedTestsCount?: number;
}

export interface TestChapter {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  order: number;
  status: PublicationStatus;
  createdAt: string;
  testsCount?: number;
}

export interface TestItem {
  id: string;
  courseId: string;
  chapterId: string;
  type: TestType;
  title: string;
  instructions?: string;
  durationMinutes: number;
  totalMarks: number;
  negativeMarking?: number; // MCQ only, default 0.25
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  attemptsAllowed: number; // default 1
  scheduleMode: ScheduleMode;
  opensAt?: string; // UTC ISO string
  closesAt?: string; // UTC ISO string
  revealAnswers: RevealAnswersMode; // default after_close
  showRank?: boolean;
  status: PublicationStatus;
  order: number;
  createdAt: string;
  
  // Computed & client metadata
  liveState?: ComputedLiveState;
  questionCount?: number;
  userAttemptStatus?: 'not_started' | 'in_progress' | 'submitted';
  userAttemptCount?: number;
  userBestScore?: number;
  userLastAttemptId?: string;
}

export interface MCQOption {
  id: string;
  text: string;
}

export interface TestQuestion {
  id: string;
  testId: string;
  order: number;
  type: TestType;
  
  // MCQ fields
  questionText?: string;
  imageUrl?: string;
  options?: MCQOption[];
  correctOption?: string; // option id (only returned when reveal rule allows)
  explanation?: string; // only returned when reveal rule allows
  marks?: number; // default 1 for MCQ
  sectionTag?: string;

  // Descriptive fields
  prompt?: string; // max 500 characters
  syllabusTag?: 'ESI' | 'FM' | 'English';
  modelAnswer?: string;
  keyPoints?: string[];
}

export interface MCQAttempt {
  id: string;
  userId: string;
  studentName?: string;
  testId: string;
  courseId: string;
  chapterId: string;
  startedAt: string; // UTC ISO
  submittedAt?: string; // UTC ISO
  answers: Record<string, string>; // questionId -> chosenOptionId
  markedForReview: Record<string, boolean>; // questionId -> boolean
  score: number;
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  timeTakenSeconds: number;
  status: 'in_progress' | 'submitted' | 'auto_submitted';
  totalMarks?: number;
  percentage?: number;
}

export interface TestContext {
  testId: string;
  courseId: string;
  chapterId: string;
  testTitle: string;
  courseTitle?: string;
  chapterTitle?: string;
  testType: 'descriptive' | 'mcq';
  totalMarks?: number;
  durationMinutes?: number;
  instructions?: string;
  modelAnswer?: string;
  keyPoints?: string[];
}

export interface TestSeriesStats {
  testId: string;
  totalAttempts: number;
  uniqueCandidates: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  averageTimeSeconds: number;
  scoreDistribution: { range: string; count: number }[];
  questionAccuracy?: {
    questionId: string;
    questionText: string;
    correctPercent: number;
    attemptCount: number;
  }[];
}
