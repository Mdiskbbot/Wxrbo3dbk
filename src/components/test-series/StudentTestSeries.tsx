/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  BookOpen, 
  Layers, 
  CheckCircle2, 
  Clock, 
  Calendar, 
  Lock, 
  Play, 
  RotateCcw, 
  ChevronRight, 
  ChevronDown, 
  Search, 
  Filter, 
  Award, 
  ArrowLeft, 
  AlertCircle, 
  Sparkles, 
  FileText, 
  HelpCircle,
  Eye,
  Check,
  CheckSquare
} from 'lucide-react';
import { 
  TestCourse, 
  TestChapter, 
  TestItem, 
  SubjectTag, 
  MCQAttempt,
  TestContext
} from '../../types/testSeries';
import { 
  formatToIST, 
  getScheduleTimeRemaining,
  computeTestLiveState
} from '../../utils/testSeriesUtils';

interface StudentTestSeriesProps {
  userId: string;
  userName: string;
  onLaunchMCQ: (testData: {
    testId: string;
    testTitle: string;
    durationMinutes: number;
    totalMarks: number;
    negativeMarking: number;
    attemptId: string;
    startedAt: string;
    initialAnswers: Record<string, string>;
    initialMarkedForReview: Record<string, boolean>;
    questions: any[];
    instructions?: string;
  }) => void;
  onLaunchDescriptive: (context: TestContext, prompt: string, marks: 10 | 15, tag: string) => void;
}

export default function StudentTestSeries({
  userId,
  userName,
  onLaunchMCQ,
  onLaunchDescriptive
}: StudentTestSeriesProps) {
  
  // Real-time clock to auto-unlock scheduled tests the instant opensAt arrives
  const [currentTimeMs, setCurrentTimeMs] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTimeMs(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  const [courses, setCourses] = useState<TestCourse[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedCourseData, setSelectedCourseData] = useState<{
    course: TestCourse;
    chapters: (TestChapter & { tests: TestItem[] })[];
  } | null>(null);

  const [isLoadingCourses, setIsLoadingCourses] = useState(true);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  
  // Navigation & Filtering
  const [subjectFilter, setSubjectFilter] = useState<'All' | SubjectTag>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSubTab, setActiveSubTab] = useState<'courses' | 'my-results'>('courses');

  // Accordion open chapters
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});

  // My Results State
  const [myResults, setMyResults] = useState<{
    mcqAttempts: any[];
    descriptiveAttempts: any[];
  } | null>(null);
  const [isLoadingResults, setIsLoadingResults] = useState(false);

  // Review Modal State
  const [reviewModalData, setReviewModalData] = useState<{
    test: TestItem;
    attempt: MCQAttempt;
    revealAllowed: boolean;
    questions: any[];
  } | null>(null);
  const [isLoadingReview, setIsLoadingReview] = useState(false);

  // Fetch Courses list
  const loadCourses = async () => {
    try {
      setIsLoadingCourses(true);
      const res = await fetch('/api/test-series/courses', {
        headers: { 'x-user-id': userId }
      });
      if (res.ok) {
        const data = await res.json();
        setCourses(data.courses || []);
      }
    } catch (e) {
      console.warn('Failed to fetch test courses:', e);
    } finally {
      setIsLoadingCourses(false);
    }
  };

  useEffect(() => {
    loadCourses();

    const handleRealtimeUpdate = () => {
      loadCourses();
      if (selectedCourseId) {
        loadCourseDetails(selectedCourseId);
      }
    };

    window.addEventListener('rbi_database_updated', handleRealtimeUpdate);
    return () => {
      window.removeEventListener('rbi_database_updated', handleRealtimeUpdate);
    };
  }, [userId, selectedCourseId]);

  // Fetch Single Course Details (chapters & tests)
  const loadCourseDetails = async (courseId: string) => {
    try {
      setIsLoadingDetails(true);
      setSelectedCourseId(courseId);
      const res = await fetch(`/api/test-series/courses/${courseId}`, {
        headers: { 'x-user-id': userId }
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedCourseData(data);
        // Expand all chapters by default
        const initialExpanded: Record<string, boolean> = {};
        (data.chapters || []).forEach((ch: any) => { initialExpanded[ch.id] = true; });
        setExpandedChapters(initialExpanded);
      }
    } catch (e) {
      console.warn('Failed to load course details:', e);
    } finally {
      setIsLoadingDetails(false);
    }
  };

  // Fetch My Results
  const loadMyResults = async () => {
    try {
      setIsLoadingResults(true);
      const res = await fetch('/api/test-series/my-results', {
        headers: { 'x-user-id': userId }
      });
      if (res.ok) {
        const data = await res.json();
        setMyResults(data);
      }
    } catch (e) {
      console.warn('Failed to load test series results:', e);
    } finally {
      setIsLoadingResults(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'my-results') {
      loadMyResults();
    }
  }, [activeSubTab]);

  // Toggle chapter accordion
  const toggleChapter = (chapterId: string) => {
    setExpandedChapters(prev => ({ ...prev, [chapterId]: !prev[chapterId] }));
  };

  // Start Test action
  const handleStartTest = async (test: TestItem, chapterTitle: string, courseTitle: string) => {
    const currentLive = computeTestLiveState(test.status, test.scheduleMode, test.opensAt, test.closesAt, Date.now());
    if (currentLive === 'upcoming') {
      alert(`This test is scheduled to go live on ${formatToIST(test.opensAt)}. It will not open before that date.`);
      return;
    }
    if (currentLive === 'closed') {
      alert('This test has closed for submissions.');
      return;
    }

    try {
      const res = await fetch(`/api/test-series/tests/${test.id}/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId
        }
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Failed to start test');
        return;
      }

      const data = await res.json();

      if (test.type === 'mcq') {
        onLaunchMCQ({
          testId: test.id,
          testTitle: test.title,
          durationMinutes: data.durationMinutes,
          totalMarks: data.totalMarks,
          negativeMarking: data.negativeMarking,
          attemptId: data.attemptId,
          startedAt: data.startedAt,
          initialAnswers: data.savedAnswers || {},
          initialMarkedForReview: data.savedMarkedForReview || {},
          questions: data.questions || [],
          instructions: data.instructions
        });
      } else {
        // Descriptive test -> launch existing exam terminal with testContext
        const testContext: TestContext = {
          testId: test.id,
          courseId: test.courseId,
          chapterId: test.chapterId,
          testTitle: test.title,
          courseTitle,
          chapterTitle,
          testType: 'descriptive',
          totalMarks: data.marks,
          durationMinutes: data.durationMinutes,
          instructions: data.instructions
        };

        const marksVal = (data.marks === 10 ? 10 : 15) as 10 | 15;
        onLaunchDescriptive(testContext, data.prompt, marksVal, data.syllabusTag || 'ESI');
      }
    } catch (e: any) {
      alert(`Error starting test: ${e.message}`);
    }
  };

  // Open Review Modal for MCQ
  const handleOpenReview = async (testId: string, attemptId: string) => {
    try {
      setIsLoadingReview(true);
      const res = await fetch(`/api/test-series/tests/${testId}/review?attemptId=${attemptId}`, {
        headers: { 'x-user-id': userId }
      });
      if (res.ok) {
        const data = await res.json();
        setReviewModalData(data);
      } else {
        alert("Could not load test review.");
      }
    } catch (e: any) {
      alert(`Error loading review: ${e.message}`);
    } finally {
      setIsLoadingReview(false);
    }
  };

  // Filtered courses
  const filteredCourses = useMemo(() => {
    return courses.filter(c => {
      const matchSubject = subjectFilter === 'All' || c.subjectTag === subjectFilter;
      const matchSearch = !searchQuery.trim() || 
        c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchSubject && matchSearch;
    });
  }, [courses, subjectFilter, searchQuery]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* 1. HERO HEADER STRIP */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 clay-card border border-[#E6E0FF]/70 relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="bg-[#E6E0FF] text-[#6F7BF7] text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider font-mono">
                Phase II Curriculum
              </span>
              <span className="text-xs text-slate-400 font-mono">
                Scheduled &amp; On-Demand
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-[#3B3556]">
              RBI Grade B Test Series
            </h2>
            <p className="text-xs sm:text-sm text-[#7A7592] max-w-xl leading-relaxed">
              Targeted short courses categorized by subject. Master each chapter through authentic TCS iON Descriptive writing and timed MCQ diagnostics.
            </p>
          </div>

          {/* Sub-tab switcher: Course Catalog vs My Results */}
          <div className="flex items-center gap-1.5 p-1 bg-[#F7F5FC] rounded-2xl border border-[#F1EDF7] self-stretch md:self-auto shrink-0">
            <button
              type="button"
              onClick={() => { setActiveSubTab('courses'); setSelectedCourseId(null); }}
              className={`flex-1 md:flex-initial px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'courses'
                  ? 'bg-[#6F7BF7] text-white shadow-xs'
                  : 'text-[#7A7592] hover:text-[#3B3556]'
              }`}
            >
              Course Catalog
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('my-results')}
              className={`flex-1 md:flex-initial px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeSubTab === 'my-results'
                  ? 'bg-[#6F7BF7] text-white shadow-xs'
                  : 'text-[#7A7592] hover:text-[#3B3556]'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>My Test Results</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* VIEW A: COURSE CATALOG                                                    */}
      {/* ========================================================================= */}
      {activeSubTab === 'courses' && !selectedCourseId && (
        <div className="space-y-6">
          
          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 sm:p-4 rounded-2xl border border-[#E6E0FF]/60 shadow-xs">
            {/* Subject Filters */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {(['All', 'ESI', 'FM', 'English', 'General'] as const).map(subj => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSubjectFilter(subj)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                    subjectFilter === subj
                      ? 'bg-[#3B3556] text-white'
                      : 'bg-[#F7F5FC] text-[#7A7592] hover:bg-[#E6E0FF]/40 hover:text-[#3B3556]'
                  }`}
                >
                  {subj === 'All' ? 'All Subjects' : subj}
                </button>
              ))}
            </div>

            {/* Keyword Search */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search topic or course..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F7F5FC] focus:bg-white rounded-xl border border-transparent focus:border-[#6F7BF7] outline-none transition-all"
              />
            </div>
          </div>

          {/* Courses Grid */}
          {isLoadingCourses ? (
            <div className="py-16 text-center text-slate-400 space-y-2">
              <div className="w-8 h-8 mx-auto border-3 border-[#6F7BF7] border-t-transparent rounded-full animate-spin" />
              <div className="text-xs font-mono">Loading curriculum courses...</div>
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-[#E6E0FF] space-y-2">
              <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
              <h4 className="font-bold text-slate-700">No courses match your criteria</h4>
              <p className="text-xs text-slate-400">Try clearing filters or search keywords.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCourses.map(course => {
                const totalTests = course.totalTestsCount || 0;
                const completed = course.completedTestsCount || 0;
                const progressPct = totalTests > 0 ? Math.round((completed / totalTests) * 100) : 0;

                return (
                  <div
                    key={course.id}
                    onClick={() => loadCourseDetails(course.id)}
                    className="bg-white rounded-3xl overflow-hidden border border-[#E6E0FF]/70 hover:border-[#6F7BF7]/60 shadow-xs hover:shadow-md transition-all group cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      {/* Cover Image Banner */}
                      <div className="h-44 w-full relative overflow-hidden bg-slate-100">
                        {course.coverImage ? (
                          <img
                            src={course.coverImage}
                            alt={course.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-[#1b365d] to-[#6F7BF7] flex items-center justify-center text-white/50">
                            <BookOpen className="w-12 h-12" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                        <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-md text-[#3B3556] font-bold text-[10px] px-2.5 py-1 rounded-full uppercase tracking-wider font-mono shadow-xs">
                          {course.subjectTag}
                        </span>
                      </div>

                      {/* Course Content Info */}
                      <div className="p-5 space-y-2.5">
                        <h3 className="font-bold text-base sm:text-lg text-[#3B3556] group-hover:text-[#6F7BF7] transition-colors leading-snug line-clamp-2">
                          {course.title}
                        </h3>
                        <p className="text-xs text-[#7A7592] line-clamp-3 leading-relaxed">
                          {course.description}
                        </p>
                      </div>
                    </div>

                    {/* Footer Progress & Action */}
                    <div className="p-5 pt-0">
                      <div className="pt-3 border-t border-[#F1EDF7] space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-mono text-[#7A7592]">
                          <span>Progress: {completed} / {totalTests} Tests</span>
                          <span className="font-bold text-[#6F7BF7]">{progressPct}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-[#F1EDF7] rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-[#6F7BF7] rounded-full transition-all duration-300" 
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <div className="pt-2 flex items-center justify-between text-xs font-bold text-[#6F7BF7] group-hover:translate-x-0.5 transition-transform">
                          <span>Explore Chapters &amp; Tests</span>
                          <ChevronRight className="w-4 h-4" />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW B: COURSE CHAPTERS & TESTS ACCORDION                                 */}
      {/* ========================================================================= */}
      {activeSubTab === 'courses' && selectedCourseId && selectedCourseData && (
        <div className="space-y-6">
          
          {/* Back Navigation Button */}
          <button
            type="button"
            onClick={() => setSelectedCourseId(null)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6F7BF7] hover:text-[#5E6CE6] bg-white px-3.5 py-2 rounded-xl border border-[#E6E0FF] transition-colors cursor-pointer shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" /> Back to All Courses
          </button>

          {/* Course Details Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-[#E6E0FF]/70 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <span className="bg-[#E6E0FF] text-[#6F7BF7] text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
                {selectedCourseData.course.subjectTag}
              </span>
              <h2 className="text-xl sm:text-2xl font-bold font-display text-[#3B3556]">
                {selectedCourseData.course.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#7A7592] leading-relaxed">
                {selectedCourseData.course.description}
              </p>
            </div>

            <div className="flex items-center gap-4 bg-[#F7F5FC] p-4 rounded-2xl border border-[#F1EDF7] shrink-0">
              <div className="text-center">
                <div className="text-xl font-bold font-display text-[#3B3556]">
                  {selectedCourseData.chapters.length}
                </div>
                <div className="text-[10px] uppercase font-mono text-[#7A7592]">Chapters</div>
              </div>
              <div className="h-8 w-px bg-slate-200" />
              <div className="text-center">
                <div className="text-xl font-bold font-display text-[#6F7BF7]">
                  {selectedCourseData.chapters.reduce((sum, ch) => sum + (ch.tests?.length || 0), 0)}
                </div>
                <div className="text-[10px] uppercase font-mono text-[#7A7592]">Total Tests</div>
              </div>
            </div>
          </div>

          {/* Chapters Accordion */}
          <div className="space-y-4">
            {selectedCourseData.chapters.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-dashed border-[#E6E0FF] text-slate-400 text-xs">
                No chapters added to this course yet.
              </div>
            ) : (
              selectedCourseData.chapters.map((chapter, index) => {
                const isExpanded = !!expandedChapters[chapter.id];
                const tests = chapter.tests || [];

                return (
                  <div
                    key={chapter.id}
                    className="bg-white rounded-3xl border border-[#E6E0FF]/70 overflow-hidden shadow-xs transition-all"
                  >
                    {/* Chapter Header Toggle */}
                    <button
                      type="button"
                      onClick={() => toggleChapter(chapter.id)}
                      className="w-full text-left p-5 sm:p-6 flex items-center justify-between gap-4 hover:bg-[#F7F5FC]/50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="w-8 h-8 rounded-full bg-[#E6E0FF] text-[#6F7BF7] font-bold text-xs flex items-center justify-center shrink-0 font-mono">
                          {index + 1}
                        </div>
                        <div>
                          <h3 className="font-bold text-sm sm:text-base text-[#3B3556]">
                            {chapter.title}
                          </h3>
                          {chapter.description && (
                            <p className="text-xs text-[#7A7592] mt-0.5 line-clamp-1">
                              {chapter.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-[11px] font-mono text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">
                          {tests.length} {tests.length === 1 ? 'Test' : 'Tests'}
                        </span>
                        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                      </div>
                    </button>

                    {/* Chapter Tests List */}
                    {isExpanded && (
                      <div className="p-4 sm:p-6 pt-0 border-t border-[#F1EDF7] space-y-3 bg-[#FAFAFE]/40">
                        {tests.length === 0 ? (
                          <div className="text-center py-6 text-xs text-slate-400 font-mono">
                            No tests published in this topic yet.
                          </div>
                        ) : (
                          tests.map(test => {
                            const liveState = computeTestLiveState(test.status, test.scheduleMode, test.opensAt, test.closesAt, currentTimeMs);
                            const isLive = liveState === 'live';
                            const isUpcoming = liveState === 'upcoming';
                            const isClosed = liveState === 'closed';
                            const isAttempted = test.userAttemptStatus === 'submitted';
                            const isInProgress = test.userAttemptStatus === 'in_progress';

                            return (
                              <div
                                key={test.id}
                                className={`rounded-2xl p-4 sm:p-5 border shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-all ${
                                  isUpcoming
                                    ? 'bg-[#FAFBFF] border-blue-200/90'
                                    : 'bg-white border-[#E6E0FF]/60 hover:border-[#6F7BF7]/40'
                                }`}
                              >
                                {/* Left Info */}
                                <div className="space-y-1.5 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    {/* Test Type Pill */}
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider font-mono ${
                                      test.type === 'mcq'
                                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                        : 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                                    }`}>
                                      {test.type === 'mcq' ? 'MCQ Objective' : 'Descriptive CBT'}
                                    </span>

                                    {/* Live State Badge */}
                                    {isLive && (
                                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 font-mono">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                        LIVE NOW
                                      </span>
                                    )}
                                    {isUpcoming && (
                                      <span className="bg-blue-100 text-blue-900 border border-blue-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1.5 font-mono">
                                        <Clock className="w-3 h-3 text-blue-600 animate-pulse" />
                                        SCHEDULED (LIVE ON {formatToIST(test.opensAt)})
                                      </span>
                                    )}
                                    {isClosed && (
                                      <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-full font-mono">
                                        Closed
                                      </span>
                                    )}

                                    {/* Attempted indicator */}
                                    {isAttempted && (
                                      <span className="bg-[#D8F3E6] text-[#227B52] text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                                        <Check className="w-3 h-3" /> Attempted
                                      </span>
                                    )}
                                  </div>

                                  <h4 className="font-bold text-sm sm:text-base text-[#3B3556]">
                                    {test.title}
                                  </h4>

                                  {/* Test Parameters */}
                                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#7A7592] font-mono">
                                    <span>Time: {test.durationMinutes} mins</span>
                                    <span>Marks: {test.totalMarks} M</span>
                                    {test.type === 'mcq' && (
                                      <span>Negative: -{test.negativeMarking ?? 0.25} M</span>
                                    )}
                                    <span className={isUpcoming ? "text-blue-700 font-bold" : "text-amber-800"}>
                                      {getScheduleTimeRemaining(liveState, test.opensAt, test.closesAt, currentTimeMs)}
                                    </span>
                                  </div>

                                  {/* Scheduled Banner with Countdown when Upcoming */}
                                  {isUpcoming && test.opensAt && (
                                    <div className="mt-2.5 p-3 bg-blue-50 border border-blue-200/90 rounded-xl flex flex-wrap items-center justify-between gap-2.5 text-xs">
                                      <div className="flex items-center gap-2 text-blue-900 font-medium">
                                        <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
                                        <span>Scheduled Test: Goes live only on <strong className="font-bold text-blue-950 font-mono">{formatToIST(test.opensAt)}</strong></span>
                                      </div>
                                      <div className="bg-blue-600 text-white font-mono text-[11px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1.5 shadow-2xs">
                                        <Clock className="w-3.5 h-3.5" />
                                        <span>{getScheduleTimeRemaining('upcoming', test.opensAt, test.closesAt, currentTimeMs)}</span>
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {/* Right Actions */}
                                <div className="flex items-center gap-2 self-stretch md:self-auto shrink-0">
                                  {/* Scorecard pill if attempted */}
                                  {isAttempted && test.type === 'mcq' && test.userBestScore !== undefined && (
                                    <div className="px-3 py-1.5 bg-indigo-50 text-indigo-900 rounded-xl text-xs font-mono font-bold border border-indigo-100 text-center">
                                      Score: {test.userBestScore} / {test.totalMarks}
                                    </div>
                                  )}

                                  {/* Review Action */}
                                  {isAttempted && test.type === 'mcq' && test.userLastAttemptId && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenReview(test.id, test.userLastAttemptId!)}
                                      className="px-3.5 py-2 text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
                                    >
                                      <Eye className="w-3.5 h-3.5" /> Review
                                    </button>
                                  )}

                                  {/* Start / Resume Trigger */}
                                  {isLive ? (
                                    <button
                                      type="button"
                                      onClick={() => handleStartTest(test, chapter.title, selectedCourseData.course.title)}
                                      className={`px-4 py-2.5 rounded-xl text-xs font-bold text-white transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-xs active:scale-95 ${
                                        isInProgress
                                          ? 'bg-amber-600 hover:bg-amber-700'
                                          : 'bg-[#6F7BF7] hover:bg-[#5E6CE6]'
                                      }`}
                                    >
                                      {isInProgress ? (
                                        <>
                                          <RotateCcw className="w-3.5 h-3.5" /> Resume Test
                                        </>
                                      ) : isAttempted ? (
                                        <>
                                          <RotateCcw className="w-3.5 h-3.5" /> Retake Test
                                        </>
                                      ) : (
                                        <>
                                          <Play className="w-3.5 h-3.5 fill-current" /> Start Test
                                        </>
                                      )}
                                    </button>
                                  ) : isUpcoming ? (
                                    <button
                                      type="button"
                                      disabled
                                      title={`This test is scheduled to open on ${formatToIST(test.opensAt)}. It will unlock automatically.`}
                                      className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-500 bg-slate-100 border border-slate-200 cursor-not-allowed flex items-center justify-center gap-1.5 shadow-2xs"
                                    >
                                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                                      <span>Locked (Live {formatToIST(test.opensAt)})</span>
                                    </button>
                                  ) : (
                                    <button
                                      disabled
                                      className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-400 bg-slate-100 cursor-not-allowed flex items-center gap-1.5"
                                    >
                                      Closed
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW C: MY RESULTS & COMPLETED SCORECARDS                                 */}
      {/* ========================================================================= */}
      {activeSubTab === 'my-results' && (
        <div className="space-y-6">
          {isLoadingResults ? (
            <div className="py-16 text-center text-slate-400 space-y-2">
              <div className="w-8 h-8 mx-auto border-3 border-[#6F7BF7] border-t-transparent rounded-full animate-spin" />
              <div className="text-xs font-mono">Loading your test history...</div>
            </div>
          ) : !myResults || (myResults.mcqAttempts.length === 0 && myResults.descriptiveAttempts.length === 0) ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-[#E6E0FF] space-y-3">
              <Award className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-700">No test series attempts yet</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Explore the course catalog, take live chapter tests, and your graded scorecards will appear here.
              </p>
              <button
                type="button"
                onClick={() => setActiveSubTab('courses')}
                className="mt-2 px-4 py-2 bg-[#6F7BF7] text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-xs inline-flex items-center gap-1.5"
              >
                Browse Test Series Courses
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              
              {/* MCQ Attempts Table */}
              {myResults.mcqAttempts.length > 0 && (
                <div className="bg-white rounded-3xl p-6 border border-[#E6E0FF]/70 shadow-xs space-y-4">
                  <h3 className="font-bold text-base text-[#3B3556] flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-amber-600" /> Objective (MCQ) Tests Taken
                  </h3>

                  <div className="divide-y divide-slate-100 overflow-x-auto">
                    {myResults.mcqAttempts.map(att => (
                      <div key={att.id} className="py-3.5 flex items-center justify-between gap-4 text-xs">
                        <div className="space-y-1">
                          <div className="font-bold text-slate-900">{att.testTitle}</div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {att.courseTitle} | Submitted: {formatToIST(att.submittedAt)}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right font-mono">
                            <span className="font-bold text-emerald-700 text-sm">{att.score}</span>
                            <span className="text-slate-400 text-xs"> / {att.totalMarks || 10} M</span>
                            <div className="text-[10px] text-slate-500">{att.percentage || 0}% Acc</div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleOpenReview(att.testId, att.id)}
                            className="px-3 py-1.5 text-xs font-bold text-[#6F7BF7] hover:bg-[#E6E0FF]/40 rounded-lg transition-colors cursor-pointer"
                          >
                            Review
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Descriptive Attempts List */}
              {myResults.descriptiveAttempts.length > 0 && (
                <div className="bg-white rounded-3xl p-6 border border-[#E6E0FF]/70 shadow-xs space-y-4">
                  <h3 className="font-bold text-base text-[#3B3556] flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-600" /> Descriptive Test Scripts
                  </h3>

                  <div className="divide-y divide-slate-100 overflow-x-auto">
                    {myResults.descriptiveAttempts.map(att => (
                      <div key={att.id} className="py-3.5 flex items-center justify-between gap-4 text-xs">
                        <div className="space-y-1 max-w-xl">
                          <div className="font-bold text-slate-900">{att.testTitle}</div>
                          <div className="text-[11px] text-slate-500 line-clamp-1">{att.question}</div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {formatToIST(att.submittedAt)} | {att.wordCount} words | {Math.floor(att.timeTakenSeconds / 60)} mins
                          </div>
                        </div>

                        <div className="shrink-0 font-mono text-right">
                          <span className="bg-indigo-50 text-indigo-800 text-[11px] font-bold px-2.5 py-1 rounded-full border border-indigo-200">
                            {att.marks} Marks
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* REVIEW ANSWERS MODAL (FOR CANDIDATE MCQ REVIEW)                           */}
      {/* ========================================================================= */}
      {reviewModalData && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-3xl w-full max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  {reviewModalData.test?.title || 'Test Review'}
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  Score: <span className="font-bold text-emerald-700">{reviewModalData.attempt.score}</span> / {reviewModalData.test?.totalMarks} M | {reviewModalData.attempt.correctCount} Correct, {reviewModalData.attempt.wrongCount} Wrong
                </p>
              </div>

              <button
                type="button"
                onClick={() => setReviewModalData(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <ChevronDown className="w-5 h-5 rotate-90" />
              </button>
            </div>

            {/* Modal Content - Questions with Solutions or Locked Banner */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {!reviewModalData.revealAllowed || !reviewModalData.questions || reviewModalData.questions.length === 0 ? (
                <div className="p-8 text-center space-y-4 bg-[#FAFAFE] rounded-3xl border border-[#E6E0FF] my-4 shadow-2xs">
                  <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto shadow-xs border border-amber-200">
                    <Lock className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h4 className="font-bold text-base text-[#3B3556]">
                      Question &amp; Solution Review Locked
                    </h4>
                    <p className="text-xs text-[#7A7592] leading-relaxed">
                      {reviewModalData.message || (
                        reviewModalData.test?.closesAt 
                          ? `To preserve test integrity and fairness, full questions, options, and answer keys for this scheduled test will be disclosed only after the scheduled exam closes on ${formatToIST(reviewModalData.test.closesAt)}.`
                          : 'To preserve test integrity and fairness, full questions, options, and answer keys for this scheduled test remain locked until the scheduled exam window closes.'
                      )}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#3B3556] bg-white px-4 py-2.5 rounded-xl border border-[#E6E0FF] shadow-2xs">
                    <span>Your Recorded Score: <strong className="text-emerald-700">{reviewModalData.attempt.score}</strong> / {reviewModalData.test?.totalMarks} M ({reviewModalData.attempt.percentage || 0}%)</span>
                  </div>
                </div>
              ) : (
                reviewModalData.questions.map((q, idx) => {
                  const userChoice = q.chosenOption;
                  const correctOpt = q.correctOption;
                  const isCorrect = userChoice && userChoice === correctOpt;

                  return (
                    <div key={q.id} className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3 shadow-2xs">
                      <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100">
                        <span className="font-bold text-slate-800">Question {idx + 1}</span>
                        {reviewModalData.revealAllowed && (
                          <span>
                            {isCorrect ? (
                              <span className="text-emerald-700 font-bold flex items-center gap-1">
                                <CheckCircle2 className="w-4 h-4" /> Correct (+{q.marks || 1}M)
                              </span>
                            ) : userChoice ? (
                              <span className="text-rose-700 font-bold flex items-center gap-1">
                                <AlertCircle className="w-4 h-4" /> Incorrect (-{reviewModalData.test?.negativeMarking ?? 0.25}M)
                              </span>
                            ) : (
                              <span className="text-slate-400 font-bold">Unattempted (0M)</span>
                            )}
                          </span>
                        )}
                      </div>

                      <div className="text-sm text-slate-800 font-medium">
                        {q.questionText}
                      </div>

                      {/* Options list */}
                      <div className="space-y-2 pt-1">
                        {(q.options || []).map((opt: any) => {
                          const isChosen = userChoice === opt.id;
                          const isAnswerKey = reviewModalData.revealAllowed && opt.id === correctOpt;

                          let optClass = 'bg-slate-50 border-slate-200 text-slate-700';
                          if (isAnswerKey) {
                            optClass = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
                          } else if (isChosen && !isAnswerKey) {
                            optClass = 'bg-rose-50 border-rose-400 text-rose-950';
                          }

                          return (
                            <div
                              key={opt.id}
                              className={`p-3 rounded-xl border text-xs flex items-center justify-between ${optClass}`}
                            >
                              <span>{opt.text}</span>
                              <div className="flex items-center gap-2 font-mono font-bold text-[11px]">
                                {isChosen && <span>(Your Answer)</span>}
                                {isAnswerKey && <span className="text-emerald-700">(Correct Answer)</span>}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Explanation */}
                      {reviewModalData.revealAllowed && q.explanation && (
                        <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/80 text-xs text-slate-700 space-y-1">
                          <div className="font-bold text-amber-900">Explanation:</div>
                          <p>{q.explanation}</p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 text-right">
              <button
                type="button"
                onClick={() => setReviewModalData(null)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Close Review
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
