/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response } from 'express';
import { 
  TestCourse, 
  TestChapter, 
  TestItem, 
  TestQuestion, 
  MCQAttempt,
  ComputedLiveState
} from '../types/testSeries';
import { 
  computeTestLiveState, 
  shuffleArray,
  formatToIST,
  checkCanRevealQuestions
} from '../utils/testSeriesUtils';

export interface TestSeriesStorage {
  readData: () => any;
  writeData: (data: any) => void;
  firestoreDb?: any;
  setDoc?: any;
  doc?: any;
  deleteDoc?: any;
  cleanForFirestore?: (obj: any) => any;
}

export function createTestSeriesRouter(storage: TestSeriesStorage): Router {
  const router = Router();
  const { readData, writeData, firestoreDb, setDoc, doc, deleteDoc, cleanForFirestore } = storage;

  // Helper to persist document to Firestore if available
  const persistDoc = (collectionName: string, id: string, docData: any) => {
    if (firestoreDb && setDoc && doc && cleanForFirestore) {
      try {
        setDoc(doc(firestoreDb, collectionName, id), cleanForFirestore(docData), { merge: true }).catch(() => {});
      } catch (e) {
        console.warn(`Firestore save error on ${collectionName}/${id}:`, e);
      }
    }
  };

  const removeDoc = (collectionName: string, id: string) => {
    if (firestoreDb && deleteDoc && doc) {
      try {
        deleteDoc(doc(firestoreDb, collectionName, id)).catch(() => {});
      } catch (e) {
        console.warn(`Firestore delete error on ${collectionName}/${id}:`, e);
      }
    }
  };

  // Helper to ensure test series database tables are initialized
  const ensureTestSeriesData = (data: any) => {
    let dirty = false;
    if (!Array.isArray(data.test_courses)) {
      data.test_courses = [];
      dirty = true;
    }
    if (!Array.isArray(data.test_chapters)) {
      data.test_chapters = [];
      dirty = true;
    }
    if (!Array.isArray(data.test_items)) {
      data.test_items = [];
      dirty = true;
    }
    if (!Array.isArray(data.test_questions)) {
      data.test_questions = [];
      dirty = true;
    }
    if (!Array.isArray(data.mcq_attempts)) {
      data.mcq_attempts = [];
      dirty = true;
    }
    if (dirty) {
      writeData(data);
    }
    return data;
  };

  // Helper to extract session user strictly from verified session token
  const getSessionUser = (req: Request, data: any) => {
    const sessionUser = (req as any).user;
    if (!sessionUser || !sessionUser.id) return null;

    const user = (data.users || []).find((u: any) => u.id === sessionUser.id);
    return user || null;
  };

  // Helper to verify admin permissions strictly from verified session token
  const requireAdminAuth = (req: Request, res: Response, next: () => void) => {
    const sessionUser = (req as any).user;
    if (!sessionUser) {
      return res.status(401).json({ error: 'Unauthorized: Valid session required' });
    }

    if (sessionUser.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Forbidden: Administrative privileges required' });
    }

    const data = ensureTestSeriesData(readData());
    const adminUser = (data.users || []).find((u: any) => u.id === sessionUser.id && u.role === 'ADMIN');
    if (!adminUser) {
      return res.status(403).json({ error: 'Forbidden: Administrative account required' });
    }

    (req as any).adminUser = adminUser;
    next();
  };

  // Candidate require auth middleware
  const requireCandidateAuth = (req: Request, res: Response, next: () => void) => {
    const sessionUser = (req as any).user;
    if (!sessionUser) {
      return res.status(401).json({ error: 'Unauthorized: Valid session required' });
    }
    next();
  };

  // Enforce session check on all test series routes
  router.use((req, res, next) => {
    const sessionUser = (req as any).user;
    if (!sessionUser) {
      return res.status(401).json({ error: 'Unauthorized: Valid session required' });
    }
    next();
  });

  // =========================================================================
  // CANDIDATE ENDPOINTS
  // =========================================================================

  /**
   * GET /api/test-series/courses
   * List published courses with user's progress counts
   */
  router.get('/courses', (req: Request, res: Response) => {
    const data = ensureTestSeriesData(readData());
    const user = getSessionUser(req, data);
    const userId = user?.id;

    const courses: TestCourse[] = (data.test_courses || [])
      .filter((c: TestCourse) => c.status === 'published')
      .sort((a: TestCourse, b: TestCourse) => a.order - b.order);

    const testItems: TestItem[] = data.test_items || [];
    const mcqAttempts: MCQAttempt[] = data.mcq_attempts || [];
    const descriptiveAttempts: any[] = data.attempts || [];

    const enrichedCourses = courses.map(course => {
      const courseTests = testItems.filter(t => t.courseId === course.id && t.status === 'published');
      const totalTestsCount = courseTests.length;

      let completedTestsCount = 0;
      if (userId) {
        for (const test of courseTests) {
          if (test.type === 'mcq') {
            const hasDone = mcqAttempts.some(a => a.userId === userId && a.testId === test.id && a.status === 'submitted');
            if (hasDone) completedTestsCount++;
          } else {
            const hasDone = descriptiveAttempts.some(a => a.userId === userId && a.testId === test.id);
            if (hasDone) completedTestsCount++;
          }
        }
      }

      return {
        ...course,
        totalTestsCount,
        completedTestsCount
      };
    });

    res.json({ courses: enrichedCourses, serverTimeUtc: new Date().toISOString() });
  });

  /**
   * GET /api/test-series/courses/:id
   * Get course chapters and tests for candidate
   */
  router.get('/courses/:id', (req: Request, res: Response) => {
    const { id } = req.params;
    const data = ensureTestSeriesData(readData());
    const user = getSessionUser(req, data);
    const userId = user?.id;

    const course: TestCourse = (data.test_courses || []).find((c: TestCourse) => c.id === id);
    if (!course || (course.status !== 'published' && user?.role !== 'ADMIN')) {
      return res.status(404).json({ error: 'Course not found or unpublished' });
    }

    const chapters: TestChapter[] = (data.test_chapters || [])
      .filter((ch: TestChapter) => ch.courseId === id && (ch.status === 'published' || user?.role === 'ADMIN'))
      .sort((a: TestChapter, b: TestChapter) => a.order - b.order);

    const allTests: TestItem[] = (data.test_items || [])
      .filter((t: TestItem) => t.courseId === id && (t.status === 'published' || user?.role === 'ADMIN'))
      .sort((a: TestItem, b: TestItem) => a.order - b.order);

    const mcqAttempts: MCQAttempt[] = data.mcq_attempts || [];
    const descriptiveAttempts: any[] = data.attempts || [];
    const questions: TestQuestion[] = data.test_questions || [];

    const nowMs = Date.now();

    // Map chapters and tests
    const chaptersWithTests = chapters.map(ch => {
      const chapterTests = allTests.filter(t => t.chapterId === ch.id);
      
      const enrichedTests = chapterTests.map(test => {
        const liveState = computeTestLiveState(test.status, test.scheduleMode, test.opensAt, test.closesAt, nowMs);
        const qCount = questions.filter(q => q.testId === test.id).length;

        // User attempt info
        let userAttemptStatus: 'not_started' | 'in_progress' | 'submitted' = 'not_started';
        let userAttemptCount = 0;
        let userBestScore: number | undefined = undefined;
        let userLastAttemptId: string | undefined = undefined;

        if (userId) {
          if (test.type === 'mcq') {
            const userMcqs = mcqAttempts.filter(a => a.userId === userId && a.testId === test.id);
            userAttemptCount = userMcqs.length;
            const submitted = userMcqs.filter(a => a.status === 'submitted' || a.status === 'auto_submitted');
            if (submitted.length > 0) {
              userAttemptStatus = 'submitted';
              userBestScore = Math.max(...submitted.map(a => a.score));
              userLastAttemptId = submitted[submitted.length - 1].id;
            } else if (userMcqs.some(a => a.status === 'in_progress')) {
              userAttemptStatus = 'in_progress';
              const inProg = userMcqs.find(a => a.status === 'in_progress');
              userLastAttemptId = inProg?.id;
            }
          } else {
            const userDescs = descriptiveAttempts.filter(a => a.userId === userId && a.testId === test.id);
            userAttemptCount = userDescs.length;
            if (userAttemptCount > 0) {
              userAttemptStatus = 'submitted';
              userLastAttemptId = userDescs[userDescs.length - 1].id;
            }
          }
        }

        return {
          ...test,
          liveState,
          questionCount: qCount,
          userAttemptStatus,
          userAttemptCount,
          userBestScore,
          userLastAttemptId
        };
      });

      return {
        ...ch,
        tests: enrichedTests
      };
    });

    res.json({
      course,
      chapters: chaptersWithTests,
      serverTimeUtc: new Date().toISOString()
    });
  });

  /**
   * POST /api/test-series/tests/:id/start
   * Start a test (MCQ or Descriptive)
   */
  router.post('/tests/:id/start', (req: Request, res: Response) => {
    const { id } = req.params;
    const data = ensureTestSeriesData(readData());
    const user = getSessionUser(req, data);

    if (!user) {
      return res.status(401).json({ error: 'Candidate session required to launch tests' });
    }

    if (!user.isActive || user.status === 'banned' || user.status === 'rejected') {
      return res.status(403).json({ error: 'Your account is pending or suspended' });
    }

    const test: TestItem = (data.test_items || []).find((t: TestItem) => t.id === id);
    if (!test || test.status === 'archived') {
      return res.status(404).json({ error: 'Test not found or archived' });
    }

    const nowMs = Date.now();
    const liveState = computeTestLiveState(test.status, test.scheduleMode, test.opensAt, test.closesAt, nowMs);

    // Only allow live tests unless admin previewing
    if (liveState !== 'live' && user.role !== 'ADMIN') {
      if (liveState === 'upcoming') {
        const scheduledTimeStr = test.opensAt ? formatToIST(test.opensAt) : 'the scheduled date';
        return res.status(403).json({ 
          error: `This test is scheduled to go live on ${scheduledTimeStr}. It will not be accessible before that date.`,
          opensAt: test.opensAt,
          liveState: 'upcoming'
        });
      }
      if (liveState === 'closed') {
        return res.status(403).json({ error: 'This test has closed for submissions', liveState: 'closed' });
      }
      return res.status(403).json({ error: 'This test is not currently available', liveState });
    }

    // Attempt count validation
    const mcqAttempts: MCQAttempt[] = data.mcq_attempts || [];
    const descriptiveAttempts: any[] = data.attempts || [];

    if (test.type === 'mcq') {
      const priorAttempts = mcqAttempts.filter(a => a.userId === user.id && a.testId === test.id && (a.status === 'submitted' || a.status === 'auto_submitted'));
      if (priorAttempts.length >= (test.attemptsAllowed || 1) && user.role !== 'ADMIN') {
        return res.status(403).json({ error: `Maximum allowed attempts (${test.attemptsAllowed}) reached for this test.` });
      }
    } else {
      const priorAttempts = descriptiveAttempts.filter(a => a.userId === user.id && a.testId === test.id);
      if (priorAttempts.length >= (test.attemptsAllowed || 1) && user.role !== 'ADMIN') {
        return res.status(403).json({ error: `Maximum allowed attempts (${test.attemptsAllowed}) reached for this test.` });
      }
    }

    // Retrieve test questions
    let testQuestions: TestQuestion[] = (data.test_questions || [])
      .filter((q: TestQuestion) => q.testId === test.id)
      .sort((a: TestQuestion, b: TestQuestion) => a.order - b.order);

    if (testQuestions.length === 0) {
      return res.status(400).json({ error: 'This test currently has no questions configured.' });
    }

    if (test.type === 'mcq') {
      // Shuffle questions if enabled
      if (test.shuffleQuestions) {
        testQuestions = shuffleArray(testQuestions);
      }

      // Check if user has an existing in-progress attempt
      let activeAttempt = mcqAttempts.find(a => a.userId === user.id && a.testId === test.id && a.status === 'in_progress');

      if (!activeAttempt) {
        activeAttempt = {
          id: `mcq-att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          userId: user.id,
          studentName: user.name || user.username,
          testId: test.id,
          courseId: test.courseId,
          chapterId: test.chapterId,
          startedAt: new Date().toISOString(),
          answers: {},
          markedForReview: {},
          score: 0,
          correctCount: 0,
          wrongCount: 0,
          unattemptedCount: testQuestions.length,
          timeTakenSeconds: 0,
          status: 'in_progress',
          totalMarks: test.totalMarks
        };

        data.mcq_attempts = [activeAttempt, ...(data.mcq_attempts || [])];
        writeData(data);
        persistDoc('mcq_attempts', activeAttempt.id, activeAttempt);
      }

      // Strip correct answers & explanations from student question payload!
      const sanitizedQuestions = testQuestions.map(q => {
        let options = q.options || [];
        if (test.shuffleOptions) {
          options = shuffleArray(options);
        }
        return {
          id: q.id,
          testId: q.testId,
          order: q.order,
          type: q.type,
          questionText: q.questionText,
          imageUrl: q.imageUrl,
          options,
          marks: q.marks || 1,
          sectionTag: q.sectionTag
          // Omit correctOption and explanation
        };
      });

      return res.json({
        attemptId: activeAttempt.id,
        startedAt: activeAttempt.startedAt,
        durationMinutes: test.durationMinutes,
        totalMarks: test.totalMarks,
        negativeMarking: test.negativeMarking ?? 0.25,
        testTitle: test.title,
        instructions: test.instructions,
        savedAnswers: activeAttempt.answers || {},
        savedMarkedForReview: activeAttempt.markedForReview || {},
        questions: sanitizedQuestions,
        serverTimeUtc: new Date().toISOString()
      });
    } else {
      // Descriptive test: strictly 1 question per test
      const q = testQuestions[0];
      return res.json({
        testId: test.id,
        courseId: test.courseId,
        chapterId: test.chapterId,
        testTitle: test.title,
        instructions: test.instructions,
        durationMinutes: test.durationMinutes,
        marks: q.marks || test.totalMarks || 15,
        prompt: q.prompt,
        syllabusTag: q.syllabusTag || 'ESI',
        serverTimeUtc: new Date().toISOString()
      });
    }
  });

  /**
   * POST /api/test-series/tests/:id/answers
   * Autosave MCQ answers in progress
   */
  router.post('/tests/:id/answers', (req: Request, res: Response) => {
    const { id } = req.params;
    const { attemptId, answers, markedForReview } = req.body;
    const data = ensureTestSeriesData(readData());
    const user = getSessionUser(req, data);

    if (!user || !attemptId) {
      return res.status(400).json({ error: 'Missing parameters or unauthenticated' });
    }

    const attempt = (data.mcq_attempts || []).find((a: MCQAttempt) => a.id === attemptId && a.testId === id);
    if (!attempt) {
      return res.status(404).json({ error: 'Attempt not found' });
    }

    if (attempt.userId !== user.id && user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Unauthorized attempt access' });
    }

    if (attempt.status !== 'in_progress') {
      return res.json({ success: false, message: 'Attempt has already been submitted', status: attempt.status });
    }

    attempt.answers = answers || {};
    attempt.markedForReview = markedForReview || {};

    writeData(data);
    persistDoc('mcq_attempts', attempt.id, attempt);

    res.json({ success: true, savedAt: new Date().toISOString() });
  });

  /**
   * POST /api/test-series/tests/:id/submit
   * Submit MCQ test with strict server-side grading
   */
  router.post('/tests/:id/submit', (req: Request, res: Response) => {
    const { id } = req.params;
    const { attemptId, answers, markedForReview } = req.body;
    const data = ensureTestSeriesData(readData());
    const user = getSessionUser(req, data);

    if (!user || !attemptId) {
      return res.status(400).json({ error: 'Missing attempt identifier or session' });
    }

    const attempt: MCQAttempt = (data.mcq_attempts || []).find((a: MCQAttempt) => a.id === attemptId && a.testId === id);
    if (!attempt) {
      return res.status(404).json({ error: 'Attempt record not found' });
    }

    if (attempt.userId !== user.id && user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Unauthorized attempt access' });
    }

    const test: TestItem = (data.test_items || []).find((t: TestItem) => t.id === id);
    if (!test) {
      return res.status(404).json({ error: 'Associated test not found' });
    }

    const finalAnswers = answers || attempt.answers || {};
    const finalMarked = markedForReview || attempt.markedForReview || {};

    const questions: TestQuestion[] = (data.test_questions || []).filter((q: TestQuestion) => q.testId === id);

    const now = new Date();
    const startedMs = new Date(attempt.startedAt).getTime();
    const elapsedSeconds = Math.max(0, Math.floor((now.getTime() - startedMs) / 1000));

    // Time enforcement (+10s network grace)
    const allowedSeconds = (test.durationMinutes * 60) + 10;
    const isAutoSubmitted = elapsedSeconds > allowedSeconds;

    // Strict Server-Side Evaluation
    let correctCount = 0;
    let wrongCount = 0;
    let unattemptedCount = 0;
    let rawScore = 0;

    const negPerWrong = Number(test.negativeMarking ?? 0.25);

    questions.forEach(q => {
      const chosen = finalAnswers[q.id];
      const marksForQ = Number(q.marks || 1);

      if (!chosen) {
        unattemptedCount++;
      } else if (chosen === q.correctOption) {
        correctCount++;
        rawScore += marksForQ;
      } else {
        wrongCount++;
        rawScore -= negPerWrong;
      }
    });

    const finalScore = Math.round(rawScore * 100) / 100;
    const percentage = test.totalMarks > 0 ? Math.round((finalScore / test.totalMarks) * 1000) / 10 : 0;

    attempt.answers = finalAnswers;
    attempt.markedForReview = finalMarked;
    attempt.submittedAt = now.toISOString();
    attempt.timeTakenSeconds = elapsedSeconds;
    attempt.score = finalScore;
    attempt.correctCount = correctCount;
    attempt.wrongCount = wrongCount;
    attempt.unattemptedCount = unattemptedCount;
    attempt.status = isAutoSubmitted ? 'auto_submitted' : 'submitted';
    attempt.percentage = percentage;

    writeData(data);
    persistDoc('mcq_attempts', attempt.id, attempt);

    // Determine if answers can be revealed to candidate using strict security policy
    const canReveal = checkCanRevealQuestions(test, user.role, now.getTime());

    let revealedQuestions = null;
    if (canReveal) {
      revealedQuestions = questions.map(q => ({
        id: q.id,
        order: q.order,
        questionText: q.questionText,
        imageUrl: q.imageUrl,
        options: q.options,
        correctOption: q.correctOption,
        explanation: q.explanation,
        marks: q.marks || 1,
        sectionTag: q.sectionTag
      }));
    }

    res.json({
      success: true,
      attempt,
      revealAllowed: canReveal,
      questions: revealedQuestions,
      message: isAutoSubmitted 
        ? 'Time expired. Test auto-submitted successfully.' 
        : (canReveal ? 'Test submitted successfully!' : 'Test submitted successfully! Detailed question & solution review is locked until the scheduled exam closes.')
    });
  });

  /**
   * GET /api/test-series/tests/:id/review
   * Review submitted attempt (applies strict answer reveal rules)
   */
  router.get('/tests/:id/review', (req: Request, res: Response) => {
    const { id } = req.params;
    const { attemptId } = req.query;
    const data = ensureTestSeriesData(readData());
    const user = getSessionUser(req, data);

    if (!user || !attemptId) {
      return res.status(400).json({ error: 'Missing attempt ID or unauthenticated' });
    }

    const attempt: MCQAttempt = (data.mcq_attempts || []).find((a: MCQAttempt) => a.id === attemptId && a.testId === id);
    if (!attempt) {
      return res.status(404).json({ error: 'Attempt not found' });
    }

    if (attempt.userId !== user.id && user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Unauthorized attempt access' });
    }

    const test: TestItem = (data.test_items || []).find((t: TestItem) => t.id === id);
    if (!test) {
      return res.status(404).json({ error: 'Test not found' });
    }

    const questions: TestQuestion[] = (data.test_questions || []).filter((q: TestQuestion) => q.testId === id);

    const nowMs = Date.now();
    const canReveal = checkCanRevealQuestions(test, user.role, nowMs);

    // CRITICAL: If review is not allowed yet (e.g. test is scheduled and window is open/upcoming),
    // processedQuestions MUST BE EMPTY array to guarantee ZERO question/option leakage!
    let processedQuestions: any[] = [];

    if (canReveal) {
      processedQuestions = questions.map(q => {
        const chosen = attempt.answers?.[q.id];
        const isCorrect = chosen ? chosen === q.correctOption : false;

        return {
          id: q.id,
          order: q.order,
          questionText: q.questionText,
          imageUrl: q.imageUrl,
          options: q.options,
          marks: q.marks || 1,
          sectionTag: q.sectionTag,
          chosenOption: chosen || null,
          isCorrect: isCorrect,
          correctOption: q.correctOption,
          explanation: q.explanation
        };
      });
    }

    res.json({
      attempt,
      test: {
        id: test.id,
        title: test.title,
        type: test.type,
        totalMarks: test.totalMarks,
        durationMinutes: test.durationMinutes,
        negativeMarking: test.negativeMarking,
        scheduleMode: test.scheduleMode,
        opensAt: test.opensAt,
        closesAt: test.closesAt,
        revealAnswers: test.revealAnswers
      },
      revealAllowed: canReveal,
      questions: processedQuestions,
      message: canReveal
        ? undefined
        : (test.closesAt 
            ? `Full question paper and solution review for this scheduled test will unlock on ${formatToIST(test.closesAt)}.`
            : 'Full question paper and solution review for this scheduled test is locked until the scheduled exam window closes.')
    });
  });

  /**
   * GET /api/test-series/my-results
   * Returns candidate's completed test series attempts
   */
  router.get('/my-results', (req: Request, res: Response) => {
    const data = ensureTestSeriesData(readData());
    const user = getSessionUser(req, data);

    if (!user) {
      return res.status(401).json({ error: 'Candidate session required' });
    }

    const mcqAttempts = (data.mcq_attempts || [])
      .filter((a: MCQAttempt) => a.userId === user.id && (a.status === 'submitted' || a.status === 'auto_submitted'))
      .map((a: MCQAttempt) => {
        const test = (data.test_items || []).find((t: TestItem) => t.id === a.testId);
        const course = (data.test_courses || []).find((c: TestCourse) => c.id === a.courseId);
        return {
          ...a,
          testTitle: test?.title || 'MCQ Practice Test',
          courseTitle: course?.title || 'Test Series Course',
          type: 'mcq' as const
        };
      });

    const descriptiveAttempts = (data.attempts || [])
      .filter((a: any) => a.userId === user.id && !!a.testId)
      .map((a: any) => {
        const test = (data.test_items || []).find((t: TestItem) => t.id === a.testId);
        const course = (data.test_courses || []).find((c: TestCourse) => c.id === a.courseId);
        return {
          id: a.id,
          userId: a.userId,
          studentName: a.studentName,
          testId: a.testId,
          courseId: a.courseId,
          chapterId: a.chapterId,
          testTitle: test?.title || a.testTitle || 'Descriptive Practice Test',
          courseTitle: course?.title || 'Test Series Course',
          submittedAt: a.submittedAt,
          wordCount: a.wordCount,
          timeTakenSeconds: a.timeTakenSeconds,
          marks: a.marks,
          question: a.question,
          answer: a.answer,
          type: 'descriptive' as const
        };
      });

    res.json({
      mcqAttempts,
      descriptiveAttempts
    });
  });

  // =========================================================================
  // ADMIN PANEL ENDPOINTS
  // =========================================================================

  /**
   * GET /api/admin/test-series/overview
   */
  router.get('/admin/overview', requireAdminAuth, (req: Request, res: Response) => {
    const data = ensureTestSeriesData(readData());
    res.json({
      totalCourses: (data.test_courses || []).length,
      totalChapters: (data.test_chapters || []).length,
      totalTests: (data.test_items || []).length,
      totalMcqAttempts: (data.mcq_attempts || []).length,
      totalQuestions: (data.test_questions || []).length
    });
  });

  /**
   * GET /api/admin/test-series/courses
   * List all courses for admin
   */
  router.get('/admin/courses', requireAdminAuth, (req: Request, res: Response) => {
    const data = ensureTestSeriesData(readData());
    const courses = (data.test_courses || []).sort((a: any, b: any) => a.order - b.order);
    res.json(courses);
  });

  /**
   * POST /api/admin/test-series/courses
   * Create or update course
   */
  router.post('/admin/courses', requireAdminAuth, (req: Request, res: Response) => {
    const { id, title, description, coverImage, subjectTag, order, status } = req.body;
    if (!title || !description) {
      return res.status(400).json({ error: 'Title and description are required' });
    }

    const data = ensureTestSeriesData(readData());
    const courses = data.test_courses || [];
    const now = new Date().toISOString();

    let course: TestCourse;
    if (id) {
      const idx = courses.findIndex((c: TestCourse) => c.id === id);
      if (idx === -1) return res.status(404).json({ error: 'Course not found' });
      course = {
        ...courses[idx],
        title: title.trim(),
        description: description.trim().slice(0, 300),
        coverImage: coverImage?.trim() || courses[idx].coverImage,
        subjectTag: subjectTag || courses[idx].subjectTag || 'General',
        order: Number(order ?? courses[idx].order ?? courses.length),
        status: status || courses[idx].status || 'draft',
        updatedAt: now
      };
      courses[idx] = course;
    } else {
      course = {
        id: `course-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: title.trim(),
        description: description.trim().slice(0, 300),
        coverImage: coverImage?.trim() || 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=800&q=80',
        subjectTag: subjectTag || 'General',
        order: Number(order ?? courses.length + 1),
        status: status || 'draft',
        createdAt: now,
        updatedAt: now
      };
      courses.push(course);
    }

    data.test_courses = courses;
    writeData(data);
    persistDoc('test_courses', course.id, course);

    res.json({ success: true, course });
  });

  /**
   * DELETE /api/admin/test-series/courses/:id
   * Soft archive if attempts exist; delete if none
   */
  router.delete('/admin/courses/:id', requireAdminAuth, (req: Request, res: Response) => {
    const { id } = req.params;
    const data = ensureTestSeriesData(readData());

    const courseIdx = (data.test_courses || []).findIndex((c: TestCourse) => c.id === id);
    if (courseIdx === -1) {
      return res.status(404).json({ error: 'Course not found' });
    }

    // Check if any attempts exist for this course
    const hasAttempts = 
      (data.mcq_attempts || []).some((a: MCQAttempt) => a.courseId === id) ||
      (data.attempts || []).some((a: any) => a.courseId === id);

    if (hasAttempts) {
      // Archive instead of delete
      data.test_courses[courseIdx].status = 'archived';
      writeData(data);
      persistDoc('test_courses', id, data.test_courses[courseIdx]);
      return res.json({ success: true, archived: true, message: 'Course has recorded candidate attempts; archived safely.' });
    }

    // Hard delete when 0 attempts
    const [deleted] = data.test_courses.splice(courseIdx, 1);
    writeData(data);
    removeDoc('test_courses', id);
    res.json({ success: true, deleted: true, course: deleted });
  });

  /**
   * POST /api/admin/test-series/chapters
   * Create or update chapter
   */
  router.post('/admin/chapters', requireAdminAuth, (req: Request, res: Response) => {
    const { id, courseId, title, description, order, status } = req.body;
    if (!courseId || !title) {
      return res.status(400).json({ error: 'Course ID and chapter title are required' });
    }

    const data = ensureTestSeriesData(readData());
    const chapters = data.test_chapters || [];
    const now = new Date().toISOString();

    let chapter: TestChapter;
    if (id) {
      const idx = chapters.findIndex((c: TestChapter) => c.id === id);
      if (idx === -1) return res.status(404).json({ error: 'Chapter not found' });
      chapter = {
        ...chapters[idx],
        title: title.trim(),
        description: description?.trim() || '',
        order: Number(order ?? chapters[idx].order ?? chapters.length),
        status: status || chapters[idx].status || 'published'
      };
      chapters[idx] = chapter;
    } else {
      chapter = {
        id: `chap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        courseId,
        title: title.trim(),
        description: description?.trim() || '',
        order: Number(order ?? chapters.filter((c: any) => c.courseId === courseId).length + 1),
        status: status || 'published',
        createdAt: now
      };
      chapters.push(chapter);
    }

    data.test_chapters = chapters;
    writeData(data);
    persistDoc('test_chapters', chapter.id, chapter);

    res.json({ success: true, chapter });
  });

  /**
   * DELETE /api/admin/test-series/chapters/:id
   */
  router.delete('/admin/chapters/:id', requireAdminAuth, (req: Request, res: Response) => {
    const { id } = req.params;
    const data = ensureTestSeriesData(readData());

    const chapIdx = (data.test_chapters || []).findIndex((c: TestChapter) => c.id === id);
    if (chapIdx === -1) return res.status(404).json({ error: 'Chapter not found' });

    const hasAttempts = 
      (data.mcq_attempts || []).some((a: MCQAttempt) => a.chapterId === id) ||
      (data.attempts || []).some((a: any) => a.chapterId === id);

    if (hasAttempts) {
      data.test_chapters[chapIdx].status = 'archived';
      writeData(data);
      persistDoc('test_chapters', id, data.test_chapters[chapIdx]);
      return res.json({ success: true, archived: true, message: 'Chapter has recorded candidate attempts; archived safely.' });
    }

    const [deleted] = data.test_chapters.splice(chapIdx, 1);
    writeData(data);
    removeDoc('test_chapters', id);
    res.json({ success: true, deleted: true, chapter: deleted });
  });

  /**
   * POST /api/admin/test-series/tests
   * Create or update test item
   */
  router.post('/admin/tests', requireAdminAuth, (req: Request, res: Response) => {
    const {
      id,
      courseId,
      chapterId,
      type,
      title,
      instructions,
      durationMinutes,
      totalMarks,
      negativeMarking,
      shuffleQuestions,
      shuffleOptions,
      attemptsAllowed,
      scheduleMode,
      opensAt,
      closesAt,
      revealAnswers,
      showRank,
      status,
      order
    } = req.body;

    if (!courseId || !chapterId || !title || !type) {
      return res.status(400).json({ error: 'courseId, chapterId, title, and type are required' });
    }

    const data = ensureTestSeriesData(readData());
    const tests = data.test_items || [];
    const now = new Date().toISOString();

    let test: TestItem;
    if (id) {
      const idx = tests.findIndex((t: TestItem) => t.id === id);
      if (idx === -1) return res.status(404).json({ error: 'Test not found' });
      test = {
        ...tests[idx],
        courseId,
        chapterId,
        type,
        title: title.trim(),
        instructions: instructions || '',
        durationMinutes: Number(durationMinutes || (type === 'mcq' ? 15 : 30)),
        totalMarks: Number(totalMarks || (type === 'mcq' ? 10 : 15)),
        negativeMarking: type === 'mcq' ? Number(negativeMarking ?? 0.25) : 0,
        shuffleQuestions: !!shuffleQuestions,
        shuffleOptions: !!shuffleOptions,
        attemptsAllowed: Number(attemptsAllowed || 1),
        scheduleMode: (opensAt && (!scheduleMode || scheduleMode === 'scheduled')) ? 'scheduled' : (scheduleMode || 'always'),
        opensAt: opensAt || undefined,
        closesAt: closesAt || undefined,
        revealAnswers: revealAnswers || 'after_close',
        showRank: !!showRank,
        status: status || tests[idx].status || 'draft',
        order: Number(order ?? tests[idx].order ?? tests.length)
      };
      tests[idx] = test;
    } else {
      test = {
        id: `test-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        courseId,
        chapterId,
        type,
        title: title.trim(),
        instructions: instructions || '',
        durationMinutes: Number(durationMinutes || (type === 'mcq' ? 15 : 30)),
        totalMarks: Number(totalMarks || (type === 'mcq' ? 10 : 15)),
        negativeMarking: type === 'mcq' ? Number(negativeMarking ?? 0.25) : 0,
        shuffleQuestions: !!shuffleQuestions,
        shuffleOptions: !!shuffleOptions,
        attemptsAllowed: Number(attemptsAllowed || 1),
        scheduleMode: (opensAt && (!scheduleMode || scheduleMode === 'scheduled')) ? 'scheduled' : (scheduleMode || 'always'),
        opensAt: opensAt || undefined,
        closesAt: closesAt || undefined,
        revealAnswers: revealAnswers || 'after_close',
        showRank: !!showRank,
        status: status || 'draft',
        order: Number(order ?? tests.filter((t: any) => t.chapterId === chapterId).length + 1),
        createdAt: now
      };
      tests.push(test);
    }

    data.test_items = tests;
    writeData(data);
    persistDoc('test_items', test.id, test);

    res.json({ success: true, test });
  });

  /**
   * POST /api/test-series/admin/tests/:id/schedule
   * Dedicated endpoint to schedule when a test goes live (or make it always live)
   */
  router.post('/admin/tests/:id/schedule', requireAdminAuth, (req: Request, res: Response) => {
    const { id } = req.params;
    const { scheduleMode, opensAt, closesAt } = req.body;
    const data = ensureTestSeriesData(readData());

    const testIdx = (data.test_items || []).findIndex((t: TestItem) => t.id === id);
    if (testIdx === -1) return res.status(404).json({ error: 'Test not found' });

    const targetTest = data.test_items[testIdx];
    const resolvedMode = (opensAt && (!scheduleMode || scheduleMode === 'scheduled')) ? 'scheduled' : (scheduleMode || 'always');

    data.test_items[testIdx] = {
      ...targetTest,
      scheduleMode: resolvedMode,
      opensAt: resolvedMode === 'scheduled' ? (opensAt || undefined) : undefined,
      closesAt: resolvedMode === 'scheduled' ? (closesAt || undefined) : undefined,
    };

    writeData(data);
    persistDoc('test_items', id, data.test_items[testIdx]);

    const liveState = computeTestLiveState(
      data.test_items[testIdx].status,
      data.test_items[testIdx].scheduleMode,
      data.test_items[testIdx].opensAt,
      data.test_items[testIdx].closesAt,
      Date.now()
    );

    res.json({
      success: true,
      test: data.test_items[testIdx],
      liveState,
      message: resolvedMode === 'scheduled' && opensAt
        ? `Test scheduled to go live on ${formatToIST(opensAt)}. It will remain locked for candidates until then.`
        : 'Test is set to always live on-demand.'
    });
  });

  /**
   * DELETE /api/admin/test-series/tests/:id
   */
  router.delete('/admin/tests/:id', requireAdminAuth, (req: Request, res: Response) => {
    const { id } = req.params;
    const data = ensureTestSeriesData(readData());

    const testIdx = (data.test_items || []).findIndex((t: TestItem) => t.id === id);
    if (testIdx === -1) return res.status(404).json({ error: 'Test not found' });

    const hasAttempts = 
      (data.mcq_attempts || []).some((a: MCQAttempt) => a.testId === id) ||
      (data.attempts || []).some((a: any) => a.testId === id);

    if (hasAttempts) {
      data.test_items[testIdx].status = 'archived';
      writeData(data);
      persistDoc('test_items', id, data.test_items[testIdx]);
      return res.json({ success: true, archived: true, message: 'Test has recorded candidate attempts; archived safely.' });
    }

    const [deleted] = data.test_items.splice(testIdx, 1);
    // Also remove questions if hard deleted
    data.test_questions = (data.test_questions || []).filter((q: TestQuestion) => q.testId !== id);

    writeData(data);
    removeDoc('test_items', id);
    res.json({ success: true, deleted: true, test: deleted });
  });

  /**
   * POST /api/admin/test-series/tests/:id/duplicate
   * Duplicates a test and its questions into a draft
   */
  router.post('/admin/tests/:id/duplicate', requireAdminAuth, (req: Request, res: Response) => {
    const { id } = req.params;
    const data = ensureTestSeriesData(readData());

    const originalTest: TestItem = (data.test_items || []).find((t: TestItem) => t.id === id);
    if (!originalTest) return res.status(404).json({ error: 'Original test not found' });

    const newTestId = `test-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const duplicatedTest: TestItem = {
      ...originalTest,
      id: newTestId,
      title: `${originalTest.title} (Copy)`,
      status: 'draft',
      createdAt: new Date().toISOString(),
      order: (originalTest.order || 0) + 1
    };

    data.test_items.push(duplicatedTest);
    persistDoc('test_items', newTestId, duplicatedTest);

    // Duplicate questions
    const originalQuestions: TestQuestion[] = (data.test_questions || []).filter((q: TestQuestion) => q.testId === id);
    const duplicatedQuestions = originalQuestions.map(q => {
      const newQId = `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newQ = {
        ...q,
        id: newQId,
        testId: newTestId
      };
      persistDoc('test_questions', newQId, newQ);
      return newQ;
    });

    data.test_questions = [...(data.test_questions || []), ...duplicatedQuestions];
    writeData(data);

    res.json({ success: true, test: duplicatedTest, questionsCount: duplicatedQuestions.length });
  });

  /**
   * GET /api/admin/test-series/tests/:id/questions
   * Get all questions for a test (including answers and explanations)
   */
  router.get('/admin/tests/:id/questions', requireAdminAuth, (req: Request, res: Response) => {
    const { id } = req.params;
    const data = ensureTestSeriesData(readData());

    const questions = (data.test_questions || [])
      .filter((q: TestQuestion) => q.testId === id)
      .sort((a: TestQuestion, b: TestQuestion) => a.order - b.order);

    res.json(questions);
  });

  /**
   * POST /api/admin/test-series/tests/:id/questions
   * Save questions list for a test
   */
  router.post('/admin/tests/:id/questions', requireAdminAuth, (req: Request, res: Response) => {
    const { id } = req.params;
    const { questions } = req.body;

    if (!Array.isArray(questions)) {
      return res.status(400).json({ error: 'questions must be an array' });
    }

    const data = ensureTestSeriesData(readData());
    const test: TestItem = (data.test_items || []).find((t: TestItem) => t.id === id);
    if (!test) return res.status(404).json({ error: 'Test not found' });

    // Remove existing questions for this test in Firestore
    const existingQIds = (data.test_questions || []).filter((q: TestQuestion) => q.testId === id).map((q: any) => q.id);
    existingQIds.forEach((qId: string) => removeDoc('test_questions', qId));

    // Format new questions
    const formattedQuestions: TestQuestion[] = questions.map((q: any, idx: number) => ({
      id: q.id || `q-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      testId: id,
      order: idx + 1,
      type: test.type,
      questionText: q.questionText?.trim() || '',
      imageUrl: q.imageUrl?.trim() || undefined,
      options: Array.isArray(q.options) ? q.options.map((opt: any, oIdx: number) => ({
        id: opt.id || `opt-${oIdx + 1}`,
        text: opt.text?.trim() || ''
      })) : [],
      correctOption: q.correctOption,
      explanation: q.explanation?.trim() || '',
      marks: Number(q.marks || (test.type === 'mcq' ? 1 : 15)),
      sectionTag: q.sectionTag || undefined,
      prompt: q.prompt?.trim() || '',
      syllabusTag: q.syllabusTag || 'ESI',
      modelAnswer: q.modelAnswer?.trim() || '',
      keyPoints: Array.isArray(q.keyPoints) ? q.keyPoints : []
    }));

    // Update local DB
    data.test_questions = [
      ...(data.test_questions || []).filter((q: TestQuestion) => q.testId !== id),
      ...formattedQuestions
    ];

    writeData(data);
    formattedQuestions.forEach(q => persistDoc('test_questions', q.id, q));

    res.json({ success: true, count: formattedQuestions.length, questions: formattedQuestions });
  });

  /**
   * POST /api/admin/test-series/tests/:id/questions/bulk
   * Bulk import parser and validator with preview table
   */
  router.post('/admin/tests/:id/questions/bulk', requireAdminAuth, (req: Request, res: Response) => {
    const { rawText, commit } = req.body;
    const { id } = req.params;

    if (!rawText || typeof rawText !== 'string') {
      return res.status(400).json({ error: 'rawText string is required' });
    }

    const data = ensureTestSeriesData(readData());
    const test: TestItem = (data.test_items || []).find((t: TestItem) => t.id === id);
    if (!test) return res.status(404).json({ error: 'Test not found' });

    // Parse either JSON array or structured text
    let parsed: any[] = [];
    const errors: { row: number; error: string }[] = [];

    const trimmed = rawText.trim();
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const jsonParsed = JSON.parse(trimmed);
        if (Array.isArray(jsonParsed)) {
          parsed = jsonParsed.map((item, idx) => {
            const rowNum = idx + 1;
            const qText = item.questionText || item.question || item.prompt || '';
            if (!qText) errors.push({ row: rowNum, error: 'Missing question text' });

            const options = Array.isArray(item.options) ? item.options.map((opt: any, oIdx: number) => {
              if (typeof opt === 'string') {
                return { id: `opt-${String.fromCharCode(97 + oIdx)}`, text: opt };
              }
              return { id: opt.id || `opt-${String.fromCharCode(97 + oIdx)}`, text: opt.text || '' };
            }) : [];

            if (test.type === 'mcq' && options.length < 2) {
              errors.push({ row: rowNum, error: 'MCQ questions require at least 2 options' });
            }

            let correctOpt = item.correctOption || item.answer;
            if (correctOpt && typeof correctOpt === 'string' && correctOpt.length === 1) {
              // Convert 'A', 'B', 'C', 'D' to option id
              const letterCode = correctOpt.toLowerCase().charCodeAt(0) - 97;
              if (letterCode >= 0 && letterCode < options.length) {
                correctOpt = options[letterCode].id;
              }
            }

            return {
              id: `q-bulk-${Date.now()}-${idx}`,
              testId: id,
              order: rowNum,
              type: test.type,
              questionText: qText,
              options,
              correctOption: correctOpt || options[0]?.id,
              explanation: item.explanation || '',
              marks: Number(item.marks || (test.type === 'mcq' ? 1 : 15)),
              sectionTag: item.sectionTag || 'General'
            };
          });
        }
      } catch (err: any) {
        return res.status(400).json({ error: `JSON Parse error: ${err.message}` });
      }
    } else {
      // Structured Text parser: blocks separated by blank lines or "Q:" or numbered questions
      const blocks = trimmed.split(/\n\s*\n/);
      let rowNum = 0;

      for (const block of blocks) {
        rowNum++;
        const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
        if (lines.length === 0) continue;

        let qText = '';
        const options: { id: string; text: string }[] = [];
        let correctOptId = '';
        let explanation = '';

        for (const line of lines) {
          if (line.match(/^Q[:.]?\s+/i) || !qText) {
            qText = line.replace(/^Q[:.]?\s+/i, '').replace(/^\d+[\.\)]\s+/, '').trim();
          } else if (line.match(/^([A-F])[\.\)]\s+(.*)/i)) {
            const match = line.match(/^([A-F])[\.\)]\s+(.*)/i)!;
            const letter = match[1].toLowerCase();
            const text = match[2];
            options.push({ id: `opt-${letter}`, text });
          } else if (line.match(/^Answer[:.]?\s+([A-F])/i)) {
            const letter = line.match(/^Answer[:.]?\s+([A-F])/i)![1].toLowerCase();
            correctOptId = `opt-${letter}`;
          } else if (line.match(/^Exp(?:lanation)?[:.]?\s+(.*)/i)) {
            explanation = line.replace(/^Exp(?:lanation)?[:.]?\s+/i, '').trim();
          }
        }

        if (!qText) {
          errors.push({ row: rowNum, error: 'Question text could not be identified' });
        }
        if (test.type === 'mcq' && options.length < 2) {
          errors.push({ row: rowNum, error: `Only ${options.length} options found (minimum 2 needed)` });
        }

        parsed.push({
          id: `q-bulk-${Date.now()}-${rowNum}`,
          testId: id,
          order: rowNum,
          type: test.type,
          questionText: qText,
          options,
          correctOption: correctOptId || options[0]?.id,
          explanation,
          marks: 1,
          sectionTag: 'Imported'
        });
      }
    }

    if (commit && errors.length === 0 && parsed.length > 0) {
      // Commit parsed questions to database
      data.test_questions = [
        ...(data.test_questions || []).filter((q: TestQuestion) => q.testId !== id),
        ...parsed
      ];
      writeData(data);
      parsed.forEach(q => persistDoc('test_questions', q.id, q));
      return res.json({ success: true, committed: true, count: parsed.length });
    }

    // Return preview
    res.json({
      success: true,
      committed: false,
      totalParsed: parsed.length,
      errorsCount: errors.length,
      errors,
      preview: parsed.slice(0, 50)
    });
  });

  /**
   * GET /api/admin/test-series/tests/:id/stats
   * Aggregated test performance analytics
   */
  router.get('/admin/tests/:id/stats', requireAdminAuth, (req: Request, res: Response) => {
    const { id } = req.params;
    const data = ensureTestSeriesData(readData());

    const test: TestItem = (data.test_items || []).find((t: TestItem) => t.id === id);
    if (!test) return res.status(404).json({ error: 'Test not found' });

    if (test.type === 'mcq') {
      const attempts: MCQAttempt[] = (data.mcq_attempts || []).filter(
        (a: MCQAttempt) => a.testId === id && (a.status === 'submitted' || a.status === 'auto_submitted')
      );

      const totalAttempts = attempts.length;
      const uniqueCandidates = new Set(attempts.map(a => a.userId)).size;

      if (totalAttempts === 0) {
        return res.json({
          testId: id,
          totalAttempts: 0,
          uniqueCandidates: 0,
          averageScore: 0,
          highestScore: 0,
          lowestScore: 0,
          averageTimeSeconds: 0,
          scoreDistribution: [],
          questionAccuracy: []
        });
      }

      const scores = attempts.map(a => a.score);
      const averageScore = Math.round((scores.reduce((sum, s) => sum + s, 0) / totalAttempts) * 100) / 100;
      const highestScore = Math.max(...scores);
      const lowestScore = Math.min(...scores);
      const averageTimeSeconds = Math.round(attempts.reduce((sum, a) => sum + (a.timeTakenSeconds || 0), 0) / totalAttempts);

      // Score distribution buckets
      const totalMarks = test.totalMarks || 10;
      const buckets = [
        { range: '0-25%', count: 0 },
        { range: '26-50%', count: 0 },
        { range: '51-75%', count: 0 },
        { range: '76-100%', count: 0 }
      ];

      attempts.forEach(a => {
        const pct = totalMarks > 0 ? (a.score / totalMarks) * 100 : 0;
        if (pct <= 25) buckets[0].count++;
        else if (pct <= 50) buckets[1].count++;
        else if (pct <= 75) buckets[2].count++;
        else buckets[3].count++;
      });

      // Question accuracy %
      const questions: TestQuestion[] = (data.test_questions || []).filter((q: TestQuestion) => q.testId === id);
      const questionAccuracy = questions.map(q => {
        const questionAttempts = attempts.filter(a => a.answers && a.answers[q.id]);
        const correctAnswers = questionAttempts.filter(a => a.answers[q.id] === q.correctOption).length;
        const correctPercent = questionAttempts.length > 0 ? Math.round((correctAnswers / questionAttempts.length) * 100) : 0;

        return {
          questionId: q.id,
          questionText: q.questionText || '',
          attemptCount: questionAttempts.length,
          correctPercent
        };
      });

      res.json({
        testId: id,
        totalAttempts,
        uniqueCandidates,
        averageScore,
        highestScore,
        lowestScore,
        averageTimeSeconds,
        scoreDistribution: buckets,
        questionAccuracy
      });
    } else {
      // Descriptive stats
      const attempts = (data.attempts || []).filter((a: any) => a.testId === id);
      const totalAttempts = attempts.length;
      const uniqueCandidates = new Set(attempts.map(a => a.userId)).size;

      const words = attempts.map(a => a.wordCount || 0);
      const avgWords = totalAttempts > 0 ? Math.round(words.reduce((sum, w) => sum + w, 0) / totalAttempts) : 0;
      const avgTime = totalAttempts > 0 ? Math.round(attempts.reduce((sum, a) => sum + (a.timeTakenSeconds || 0), 0) / totalAttempts) : 0;

      res.json({
        testId: id,
        totalAttempts,
        uniqueCandidates,
        averageWordCount: avgWords,
        averageTimeSeconds: avgTime
      });
    }
  });

  return router;
}
