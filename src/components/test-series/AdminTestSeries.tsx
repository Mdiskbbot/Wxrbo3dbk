/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  BookOpen, 
  Layers, 
  Plus, 
  Trash2, 
  Edit, 
  Copy, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Save, 
  FileText, 
  BarChart3, 
  Eye, 
  ChevronRight, 
  ChevronDown, 
  Search, 
  Upload, 
  HelpCircle,
  X,
  ArrowLeft,
  Check,
  Shield,
  ExternalLink,
  Lock
} from 'lucide-react';
import { 
  TestCourse, 
  TestChapter, 
  TestItem, 
  TestQuestion, 
  SubjectTag, 
  TestType, 
  PublicationStatus, 
  ScheduleMode, 
  RevealAnswersMode,
  TestSeriesStats
} from '../../types/testSeries';
import { 
  formatToIST, 
  istInputToUTC, 
  utcToISTInput, 
  computeTestLiveState 
} from '../../utils/testSeriesUtils';
import MCQExamEngine from './MCQExamEngine';

interface AdminTestSeriesProps {
  adminUser: { id: string; username: string; name?: string };
}

export default function AdminTestSeries({ adminUser }: AdminTestSeriesProps) {
  
  // Navigation / View State
  const [courses, setCourses] = useState<TestCourse[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<TestCourse | null>(null);
  const [chapters, setChapters] = useState<TestChapter[]>([]);
  const [selectedChapter, setSelectedChapter] = useState<TestChapter | null>(null);
  const [tests, setTests] = useState<TestItem[]>([]);
  const [selectedTest, setSelectedTest] = useState<TestItem | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Course Modal
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Partial<TestCourse> | null>(null);

  // Chapter Modal
  const [isChapterModalOpen, setIsChapterModalOpen] = useState(false);
  const [editingChapter, setEditingChapter] = useState<Partial<TestChapter> | null>(null);

  // Test Modal
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [editingTest, setEditingTest] = useState<Partial<TestItem> | null>(null);

  // Dedicated Schedule Test Modal State
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [schedulingTest, setSchedulingTest] = useState<TestItem | null>(null);
  const [scheduleModeChoice, setScheduleModeChoice] = useState<ScheduleMode>('scheduled');
  const [scheduledOpensAt, setScheduledOpensAt] = useState('');
  const [scheduledClosesAt, setScheduledClosesAt] = useState('');
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);

  // Questions Manager Modal
  const [isQuestionsModalOpen, setIsQuestionsModalOpen] = useState(false);
  const [questionsList, setQuestionsList] = useState<TestQuestion[]>([]);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);

  // Bulk Import Modal
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkRawText, setBulkRawText] = useState('');
  const [bulkPreviewData, setBulkPreviewData] = useState<any>(null);
  const [isParsingBulk, setIsParsingBulk] = useState(false);

  // Stats Modal
  const [isStatsModalOpen, setIsStatsModalOpen] = useState(false);
  const [testStats, setTestStats] = useState<TestSeriesStats | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(false);

  // Student Preview Mode
  const [previewTest, setPreviewTest] = useState<TestItem | null>(null);
  const [previewQuestions, setPreviewQuestions] = useState<TestQuestion[]>([]);

  const adminHeaders = useMemo(() => ({
    'Content-Type': 'application/json',
    'x-admin-userid': adminUser.id,
    'x-admin-username': adminUser.username
  }), [adminUser]);

  // Load all Courses
  const loadCourses = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/test-series/admin/courses', { headers: adminHeaders });
      if (res.ok) {
        const data = await res.json();
        setCourses(data);
      }
    } catch (e) {
      console.warn('Failed to load courses:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, [adminHeaders]);

  // When course selected, load chapters & tests
  const handleSelectCourse = async (course: TestCourse) => {
    setSelectedCourse(course);
    setSelectedChapter(null);
    setSelectedTest(null);
    try {
      setIsLoading(true);
      const res = await fetch(`/api/test-series/courses/${course.id}`, { headers: adminHeaders });
      if (res.ok) {
        const data = await res.json();
        setChapters(data.chapters || []);
      }
    } catch (e) {
      console.warn('Failed to load course details:', e);
    } finally {
      setIsLoading(false);
    }
  };

  // Save Course
  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse?.title?.trim() || !editingCourse?.description?.trim()) {
      alert("Please enter title and description.");
      return;
    }

    try {
      const res = await fetch('/api/test-series/admin/courses', {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify(editingCourse)
      });
      if (res.ok) {
        setIsCourseModalOpen(false);
        setEditingCourse(null);
        await loadCourses();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Failed to save course');
      }
    } catch (e: any) {
      alert(`Error saving course: ${e.message}`);
    }
  };

  // Delete / Archive Course
  const handleDeleteCourse = async (id: string) => {
    if (confirm("Are you sure? If attempts exist, this course will be safely archived rather than deleted.")) {
      try {
        const res = await fetch(`/api/test-series/admin/courses/${id}`, {
          method: 'DELETE',
          headers: adminHeaders
        });
        if (res.ok) {
          const data = await res.json();
          alert(data.message || 'Course removed.');
          if (selectedCourse?.id === id) setSelectedCourse(null);
          await loadCourses();
        }
      } catch (e: any) {
        alert(`Error deleting course: ${e.message}`);
      }
    }
  };

  // Save Chapter
  const handleSaveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || !editingChapter?.title?.trim()) {
      alert("Please provide chapter title.");
      return;
    }

    try {
      const res = await fetch('/api/test-series/admin/chapters', {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          ...editingChapter,
          courseId: selectedCourse.id
        })
      });
      if (res.ok) {
        setIsChapterModalOpen(false);
        setEditingChapter(null);
        await handleSelectCourse(selectedCourse);
      }
    } catch (e: any) {
      alert(`Error saving chapter: ${e.message}`);
    }
  };

  // Delete / Archive Chapter
  const handleDeleteChapter = async (id: string) => {
    if (confirm("Delete or archive this chapter?")) {
      try {
        const res = await fetch(`/api/test-series/admin/chapters/${id}`, {
          method: 'DELETE',
          headers: adminHeaders
        });
        if (res.ok) {
          const data = await res.json();
          alert(data.message || 'Chapter removed.');
          if (selectedCourse) await handleSelectCourse(selectedCourse);
        }
      } catch (e: any) {
        alert(`Error deleting chapter: ${e.message}`);
      }
    }
  };

  // Save Test Item
  const handleSaveTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || !editingTest?.chapterId || !editingTest?.title?.trim() || !editingTest?.type) {
      alert("Please fill required fields (title, chapter, type).");
      return;
    }

    try {
      const res = await fetch('/api/test-series/admin/tests', {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          ...editingTest,
          courseId: selectedCourse.id
        })
      });
      if (res.ok) {
        setIsTestModalOpen(false);
        setEditingTest(null);
        if (selectedCourse) await handleSelectCourse(selectedCourse);
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Failed to save test');
      }
    } catch (e: any) {
      alert(`Error saving test: ${e.message}`);
    }
  };

  // Open Dedicated Schedule Modal
  const handleOpenScheduleModal = (test: TestItem) => {
    setSchedulingTest(test);
    const mode = test.scheduleMode || (test.opensAt ? 'scheduled' : 'always');
    setScheduleModeChoice(mode);
    setScheduledOpensAt(test.opensAt || '');
    setScheduledClosesAt(test.closesAt || '');
    setIsScheduleModalOpen(true);
  };

  // Save Dedicated Schedule
  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulingTest) return;

    if (scheduleModeChoice === 'scheduled' && !scheduledOpensAt) {
      alert("Please select a scheduled start date and time (IST).");
      return;
    }

    try {
      setIsSavingSchedule(true);
      const res = await fetch(`/api/test-series/admin/tests/${schedulingTest.id}/schedule`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          scheduleMode: scheduleModeChoice,
          opensAt: scheduleModeChoice === 'scheduled' ? scheduledOpensAt : null,
          closesAt: scheduleModeChoice === 'scheduled' ? (scheduledClosesAt || null) : null
        })
      });

      if (res.ok) {
        const data = await res.json();
        alert(data.message || 'Test schedule updated successfully!');
        setIsScheduleModalOpen(false);
        setSchedulingTest(null);
        if (selectedCourse) await handleSelectCourse(selectedCourse);
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Failed to update schedule');
      }
    } catch (e: any) {
      alert(`Error updating schedule: ${e.message}`);
    } finally {
      setIsSavingSchedule(false);
    }
  };

  // Quick Schedule Presets
  const handleSetQuickPreset = (type: 'hour' | 'tomorrow_morning' | 'tomorrow_evening' | 'sunday') => {
    const now = new Date();
    // Offset +5:30 for Indian Standard Time
    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const istNow = new Date(now.getTime() + istOffsetMs);

    let targetIst = new Date(istNow);

    if (type === 'hour') {
      targetIst = new Date(istNow.getTime() + 60 * 60 * 1000);
    } else if (type === 'tomorrow_morning') {
      targetIst.setDate(targetIst.getDate() + 1);
      targetIst.setHours(10, 0, 0, 0);
    } else if (type === 'tomorrow_evening') {
      targetIst.setDate(targetIst.getDate() + 1);
      targetIst.setHours(20, 0, 0, 0);
    } else if (type === 'sunday') {
      const daysUntilSunday = (7 - targetIst.getDay()) % 7 || 7;
      targetIst.setDate(targetIst.getDate() + daysUntilSunday);
      targetIst.setHours(10, 0, 0, 0);
    }

    const targetUtc = new Date(targetIst.getTime() - istOffsetMs);
    setScheduledOpensAt(targetUtc.toISOString());
    setScheduleModeChoice('scheduled');
  };

  // Delete / Archive Test
  const handleDeleteTest = async (id: string) => {
    if (confirm("Delete or archive this test?")) {
      try {
        const res = await fetch(`/api/test-series/admin/tests/${id}`, {
          method: 'DELETE',
          headers: adminHeaders
        });
        if (res.ok) {
          const data = await res.json();
          alert(data.message || 'Test removed.');
          if (selectedCourse) await handleSelectCourse(selectedCourse);
        }
      } catch (e: any) {
        alert(`Error deleting test: ${e.message}`);
      }
    }
  };

  // Duplicate Test
  const handleDuplicateTest = async (id: string) => {
    try {
      const res = await fetch(`/api/test-series/admin/tests/${id}/duplicate`, {
        method: 'POST',
        headers: adminHeaders
      });
      if (res.ok) {
        alert("Test and questions duplicated as a draft!");
        if (selectedCourse) await handleSelectCourse(selectedCourse);
      }
    } catch (e: any) {
      alert(`Error duplicating test: ${e.message}`);
    }
  };

  // Open Questions Editor
  const handleOpenQuestionsEditor = async (test: TestItem) => {
    setSelectedTest(test);
    setIsQuestionsModalOpen(true);
    try {
      setIsLoadingQuestions(true);
      const res = await fetch(`/api/test-series/admin/tests/${test.id}/questions`, { headers: adminHeaders });
      if (res.ok) {
        const data = await res.json();
        setQuestionsList(data);
      }
    } catch (e) {
      console.warn('Failed to load questions:', e);
    } finally {
      setIsLoadingQuestions(false);
    }
  };

  // Save Questions to Test
  const handleSaveQuestionsList = async () => {
    if (!selectedTest) return;
    try {
      const res = await fetch(`/api/test-series/admin/tests/${selectedTest.id}/questions`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({ questions: questionsList })
      });
      if (res.ok) {
        alert("Questions saved successfully!");
        setIsQuestionsModalOpen(false);
        if (selectedCourse) await handleSelectCourse(selectedCourse);
      }
    } catch (e: any) {
      alert(`Error saving questions: ${e.message}`);
    }
  };

  // Add Empty Question
  const handleAddEmptyQuestion = () => {
    if (!selectedTest) return;
    const newIdx = questionsList.length + 1;
    if (selectedTest.type === 'mcq') {
      const newQ: TestQuestion = {
        id: `q-${Date.now()}-${newIdx}`,
        testId: selectedTest.id,
        order: newIdx,
        type: 'mcq',
        marks: 1,
        questionText: '',
        options: [
          { id: 'opt-a', text: '' },
          { id: 'opt-b', text: '' },
          { id: 'opt-c', text: '' },
          { id: 'opt-d', text: '' }
        ],
        correctOption: 'opt-a',
        explanation: ''
      };
      setQuestionsList([...questionsList, newQ]);
    } else {
      // Descriptive: only 1 question per test
      if (questionsList.length >= 1) {
        alert("Descriptive tests are configured with 1 prompt per exam session.");
        return;
      }
      const newQ: TestQuestion = {
        id: `q-${Date.now()}-desc`,
        testId: selectedTest.id,
        order: 1,
        type: 'descriptive',
        marks: selectedTest.totalMarks || 15,
        prompt: '',
        syllabusTag: 'ESI',
        modelAnswer: '',
        keyPoints: []
      };
      setQuestionsList([newQ]);
    }
  };

  // Bulk Import Preview & Commit
  const handleParseBulk = async (commit = false) => {
    if (!selectedTest || !bulkRawText.trim()) return;
    try {
      setIsParsingBulk(true);
      const res = await fetch(`/api/test-series/admin/tests/${selectedTest.id}/questions/bulk`, {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({ rawText: bulkRawText, commit })
      });
      const data = await res.json();
      if (res.ok) {
        if (commit) {
          alert(`Successfully committed ${data.count} questions to test!`);
          setIsBulkModalOpen(false);
          setBulkRawText('');
          setBulkPreviewData(null);
          await handleOpenQuestionsEditor(selectedTest);
        } else {
          setBulkPreviewData(data);
        }
      } else {
        alert(data.error || 'Failed to parse text');
      }
    } catch (e: any) {
      alert(`Error parsing: ${e.message}`);
    } finally {
      setIsParsingBulk(false);
    }
  };

  // Open Stats Modal
  const handleOpenStats = async (test: TestItem) => {
    setSelectedTest(test);
    setIsStatsModalOpen(true);
    try {
      setIsLoadingStats(true);
      const res = await fetch(`/api/test-series/admin/tests/${test.id}/stats`, { headers: adminHeaders });
      if (res.ok) {
        const data = await res.json();
        setTestStats(data);
      }
    } catch (e) {
      console.warn('Failed to load stats:', e);
    } finally {
      setIsLoadingStats(false);
    }
  };

  // Student Preview Mode
  const handleStartStudentPreview = async (test: TestItem) => {
    try {
      const res = await fetch(`/api/test-series/admin/tests/${test.id}/questions`, { headers: adminHeaders });
      if (res.ok) {
        const qList = await res.json();
        setPreviewTest(test);
        setPreviewQuestions(qList);
      }
    } catch (e: any) {
      alert(`Error launching preview: ${e.message}`);
    }
  };

  // Render Student Preview Mode
  if (previewTest && previewTest.type === 'mcq') {
    return (
      <div className="relative">
        <div className="bg-amber-500 text-slate-900 px-4 py-2 text-xs font-bold font-mono flex items-center justify-between z-50">
          <span>STUDENT PREVIEW MODE (No attempt will be recorded)</span>
          <button
            type="button"
            onClick={() => setPreviewTest(null)}
            className="px-3 py-1 bg-slate-900 text-white rounded-md hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Exit Preview
          </button>
        </div>

        <MCQExamEngine
          testId={previewTest.id}
          testTitle={previewTest.title}
          durationMinutes={previewTest.durationMinutes}
          totalMarks={previewTest.totalMarks}
          negativeMarking={previewTest.negativeMarking ?? 0.25}
          candidateName="Administrator (Preview)"
          userId={adminUser.id}
          attemptId="preview-attempt"
          startedAt={new Date().toISOString()}
          initialAnswers={{}}
          initialMarkedForReview={{}}
          questions={previewQuestions}
          instructions={previewTest.instructions}
          onExit={() => setPreviewTest(null)}
          onSubmitComplete={(result) => {
            console.log('Preview complete:', result);
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* 1. TOP HEADER & BREADCRUMBS */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
            <span>Test Series Cockpit</span>
            {selectedCourse && (
              <>
                <span>/</span>
                <span className="text-indigo-600 font-semibold">{selectedCourse.title}</span>
              </>
            )}
          </div>
          <h2 className="text-xl font-bold text-slate-900 mt-1">
            {selectedCourse ? selectedCourse.title : 'Course Curriculum & Test Series'}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {selectedCourse && (
            <button
              type="button"
              onClick={() => setSelectedCourse(null)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> All Courses
            </button>
          )}

          {!selectedCourse ? (
            <button
              type="button"
              onClick={() => {
                setEditingCourse({
                  title: '',
                  description: '',
                  subjectTag: 'FM',
                  status: 'published',
                  coverImage: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=800&q=80',
                  order: courses.length + 1
                });
                setIsCourseModalOpen(true);
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> New Course
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setEditingChapter({
                  title: '',
                  description: '',
                  status: 'published',
                  order: chapters.length + 1
                });
                setIsChapterModalOpen(true);
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Chapter
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. COURSES LIST VIEW                                                      */}
      {/* ========================================================================= */}
      {!selectedCourse && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {courses.map(course => (
              <div
                key={course.id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-indigo-300 shadow-2xs hover:shadow-sm transition-all overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="h-36 w-full relative overflow-hidden bg-slate-100">
                    {course.coverImage && (
                      <img src={course.coverImage} alt={course.title} className="w-full h-full object-cover" />
                    )}
                    <span className="absolute top-2.5 left-2.5 bg-white/95 text-slate-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">
                      {course.subjectTag}
                    </span>
                    <span className={`absolute top-2.5 right-2.5 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase font-mono ${
                      course.status === 'published' ? 'bg-emerald-100 text-emerald-800' :
                      course.status === 'draft' ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-600'
                    }`}>
                      {course.status}
                    </span>
                  </div>

                  <div className="p-4 space-y-2">
                    <h3 className="font-bold text-sm text-slate-900 line-clamp-1">{course.title}</h3>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{course.description}</p>
                  </div>
                </div>

                <div className="p-4 pt-0 border-t border-slate-100 mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => { setEditingCourse(course); setIsCourseModalOpen(true); }}
                      className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                      title="Edit Course"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCourse(course.id)}
                      className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                      title="Archive or Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectCourse(course)}
                    className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1"
                  >
                    Manage Chapters &amp; Tests <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. SELECTED COURSE: CHAPTERS & TESTS TREE                                 */}
      {/* ========================================================================= */}
      {selectedCourse && (
        <div className="space-y-6">
          {chapters.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-slate-200 space-y-3">
              <Layers className="w-8 h-8 text-slate-300 mx-auto" />
              <h4 className="font-bold text-slate-700">No chapters configured yet</h4>
              <p className="text-xs text-slate-400">Add topics/chapters (e.g., Inflation, RBI Functions) to host descriptive and MCQ tests.</p>
              <button
                type="button"
                onClick={() => {
                  setEditingChapter({ title: '', status: 'published', order: 1 });
                  setIsChapterModalOpen(true);
                }}
                className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl cursor-pointer shadow-xs inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Create First Chapter
              </button>
            </div>
          ) : (
            chapters.map((chapter: any, chIdx) => (
              <div key={chapter.id} className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                
                {/* Chapter Top Bar */}
                <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-mono font-bold text-xs flex items-center justify-center shrink-0">
                      {chIdx + 1}
                    </span>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">{chapter.title}</h3>
                      {chapter.description && (
                        <p className="text-xs text-slate-400 line-clamp-1">{chapter.description}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTest({
                          courseId: selectedCourse.id,
                          chapterId: chapter.id,
                          type: 'mcq',
                          title: '',
                          durationMinutes: 15,
                          totalMarks: 10,
                          negativeMarking: 0.25,
                          scheduleMode: 'always',
                          revealAnswers: 'after_submit',
                          status: 'published',
                          attemptsAllowed: 3,
                          order: (chapter.tests?.length || 0) + 1
                        });
                        setIsTestModalOpen(true);
                      }}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                    >
                      <Plus className="w-3 h-3" /> Add Test
                    </button>

                    <button
                      type="button"
                      onClick={() => { setEditingChapter(chapter); setIsChapterModalOpen(true); }}
                      className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                      title="Edit Chapter"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteChapter(chapter.id)}
                      className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                      title="Archive/Delete Chapter"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Chapter Tests */}
                <div className="p-4 space-y-3">
                  {(!chapter.tests || chapter.tests.length === 0) ? (
                    <div className="text-xs text-slate-400 font-mono py-3 text-center">
                      No tests in this chapter yet. Click "Add Test" above.
                    </div>
                  ) : (
                    chapter.tests.map((test: TestItem) => {
                      const liveState = computeTestLiveState(test.status, test.scheduleMode, test.opensAt, test.closesAt);

                      return (
                        <div
                          key={test.id}
                          className="p-3.5 rounded-xl border border-slate-200/90 hover:border-slate-300 bg-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 shadow-2xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase font-mono ${
                                test.type === 'mcq' ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                              }`}>
                                {test.type.toUpperCase()}
                              </span>

                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md font-mono ${
                                liveState === 'live' ? 'bg-emerald-50 text-emerald-700' :
                                liveState === 'upcoming' ? 'bg-blue-50 text-blue-700' :
                                liveState === 'closed' ? 'bg-slate-100 text-slate-600' : 'bg-amber-50 text-amber-700'
                              }`}>
                                {liveState.toUpperCase()}
                              </span>

                              <span className="text-xs font-bold text-slate-900">{test.title}</span>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 font-mono">
                              <span>Time: {test.durationMinutes}m</span>
                              <span>Marks: {test.totalMarks}M</span>
                              {test.type === 'mcq' && <span>Negative: -{test.negativeMarking ?? 0.25}M</span>}
                              {test.scheduleMode === 'scheduled' && test.opensAt ? (
                                <span className="text-blue-700 font-semibold flex items-center gap-1 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                                  <Calendar className="w-3 h-3 text-blue-600" /> Scheduled Live: {formatToIST(test.opensAt)}
                                  {test.closesAt && <span className="text-slate-500 font-normal">to {formatToIST(test.closesAt)}</span>}
                                </span>
                              ) : (
                                <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                                  ● Available On-Demand
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Action Buttons for this test */}
                          <div className="flex flex-wrap items-center gap-1.5 self-stretch lg:self-auto shrink-0">
                            {/* Schedule Test */}
                            <button
                              type="button"
                              onClick={() => handleOpenScheduleModal(test)}
                              className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs ${
                                test.scheduleMode === 'scheduled' && test.opensAt
                                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                                  : 'text-slate-700 bg-slate-100 hover:bg-slate-200'
                              }`}
                              title="Schedule Test (Go Live only on scheduled date)"
                            >
                              <Calendar className="w-3.5 h-3.5" />
                              <span>{test.scheduleMode === 'scheduled' && test.opensAt ? 'Scheduled' : 'Schedule'}</span>
                            </button>

                            {/* Questions Manager */}
                            <button
                              type="button"
                              onClick={() => handleOpenQuestionsEditor(test)}
                              className="px-2.5 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <FileText className="w-3.5 h-3.5" /> Questions ({test.questionCount || 0})
                            </button>

                            {/* Student Preview */}
                            <button
                              type="button"
                              onClick={() => handleStartStudentPreview(test)}
                              className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                              title="Preview as Student"
                            >
                              <Eye className="w-3.5 h-3.5" /> Preview
                            </button>

                            {/* Analytics / Stats */}
                            <button
                              type="button"
                              onClick={() => handleOpenStats(test)}
                              className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                              title="Test Statistics"
                            >
                              <BarChart3 className="w-3.5 h-3.5" /> Stats
                            </button>

                            {/* Duplicate */}
                            <button
                              type="button"
                              onClick={() => handleDuplicateTest(test.id)}
                              className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                              title="Duplicate Test"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>

                            {/* Edit */}
                            <button
                              type="button"
                              onClick={() => { setEditingTest(test); setIsTestModalOpen(true); }}
                              className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                              title="Edit Test Settings"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete */}
                            <button
                              type="button"
                              onClick={() => handleDeleteTest(test.id)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                              title="Archive or Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CREATE / EDIT COURSE                                               */}
      {/* ========================================================================= */}
      {isCourseModalOpen && editingCourse && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveCourse} className="max-w-lg w-full bg-white rounded-2xl p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in">
            <h3 className="font-bold text-base text-slate-900">
              {editingCourse.id ? 'Edit Course' : 'Create New Course'}
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Course Title *</label>
                <input
                  type="text"
                  required
                  value={editingCourse.title || ''}
                  onChange={e => setEditingCourse({ ...editingCourse, title: e.target.value })}
                  placeholder="e.g. Monetary Policy & Central Banking Operations"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-600 outline-none"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="font-bold text-slate-700">Description *</label>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {(editingCourse.description || '').length} / 300 chars
                  </span>
                </div>
                <textarea
                  required
                  maxLength={300}
                  rows={3}
                  value={editingCourse.description || ''}
                  onChange={e => setEditingCourse({ ...editingCourse, description: e.target.value })}
                  placeholder="Short description for candidates (max 300 characters)..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-600 outline-none leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Subject Tag</label>
                  <select
                    value={editingCourse.subjectTag || 'FM'}
                    onChange={e => setEditingCourse({ ...editingCourse, subjectTag: e.target.value as SubjectTag })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-600 outline-none font-semibold"
                  >
                    <option value="ESI">ESI (Economic &amp; Social)</option>
                    <option value="FM">FM (Finance &amp; Management)</option>
                    <option value="English">English Writing Skills</option>
                    <option value="General">General</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Status</label>
                  <select
                    value={editingCourse.status || 'draft'}
                    onChange={e => setEditingCourse({ ...editingCourse, status: e.target.value as PublicationStatus })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-600 outline-none font-semibold"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Cover Image URL</label>
                <input
                  type="url"
                  value={editingCourse.coverImage || ''}
                  onChange={e => setEditingCourse({ ...editingCourse, coverImage: e.target.value })}
                  placeholder="https://..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-600 outline-none font-mono text-[11px]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => { setIsCourseModalOpen(false); setEditingCourse(null); }}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Save Course
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CREATE / EDIT CHAPTER                                              */}
      {/* ========================================================================= */}
      {isChapterModalOpen && editingChapter && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveChapter} className="max-w-md w-full bg-white rounded-2xl p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in">
            <h3 className="font-bold text-base text-slate-900">
              {editingChapter.id ? 'Edit Chapter / Topic' : 'Add Chapter / Topic'}
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Chapter Title *</label>
                <input
                  type="text"
                  required
                  value={editingChapter.title || ''}
                  onChange={e => setEditingChapter({ ...editingChapter, title: e.target.value })}
                  placeholder="e.g. Flexible Inflation Targeting & Liquidity Corridor"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-600 outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Description (Optional)</label>
                <textarea
                  rows={2}
                  value={editingChapter.description || ''}
                  onChange={e => setEditingChapter({ ...editingChapter, description: e.target.value })}
                  placeholder="Key concepts covered in this topic..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Display Order</label>
                  <input
                    type="number"
                    value={editingChapter.order || 1}
                    onChange={e => setEditingChapter({ ...editingChapter, order: Number(e.target.value) })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-600 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Status</label>
                  <select
                    value={editingChapter.status || 'published'}
                    onChange={e => setEditingChapter({ ...editingChapter, status: e.target.value as PublicationStatus })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-600 outline-none font-semibold"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => { setIsChapterModalOpen(false); setEditingChapter(null); }}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Save Chapter
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CREATE / EDIT TEST ITEM                                            */}
      {/* ========================================================================= */}
      {isTestModalOpen && editingTest && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveTest} className="max-w-xl w-full max-h-[90vh] overflow-y-auto bg-white rounded-2xl p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in">
            <h3 className="font-bold text-base text-slate-900">
              {editingTest.id ? 'Edit Test Parameters' : 'Create New Test'}
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Test Title *</label>
                <input
                  type="text"
                  required
                  value={editingTest.title || ''}
                  onChange={e => setEditingTest({ ...editingTest, title: e.target.value })}
                  placeholder="e.g. Diagnostic MCQ Test: Inflation Dynamics"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Test Type *</label>
                  <select
                    value={editingTest.type || 'mcq'}
                    onChange={e => setEditingTest({ ...editingTest, type: e.target.value as TestType })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-600 outline-none font-semibold"
                  >
                    <option value="mcq">MCQ (Objective)</option>
                    <option value="descriptive">Descriptive (CBT Terminal)</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Schedule Mode</label>
                  <select
                    value={editingTest.scheduleMode || 'always'}
                    onChange={e => setEditingTest({ ...editingTest, scheduleMode: e.target.value as ScheduleMode })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-600 outline-none font-semibold"
                  >
                    <option value="always">Always Live (On-Demand)</option>
                    <option value="scheduled">Scheduled Window (IST)</option>
                  </select>
                </div>
              </div>

              {/* Scheduled Timers in IST */}
              {editingTest.scheduleMode === 'scheduled' && (
                <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200 space-y-3">
                  <div className="text-[11px] font-bold text-amber-900 font-mono">
                    Schedule Dates (Calculated in Indian Standard Time - IST):
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Opens At (IST)</label>
                      <input
                        type="datetime-local"
                        value={utcToISTInput(editingTest.opensAt)}
                        onChange={e => setEditingTest({ ...editingTest, opensAt: istInputToUTC(e.target.value) })}
                        className="w-full p-2 bg-white border border-slate-200 rounded-lg outline-none font-mono text-[11px]"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Closes At (IST - Optional)</label>
                      <input
                        type="datetime-local"
                        value={utcToISTInput(editingTest.closesAt)}
                        onChange={e => setEditingTest({ ...editingTest, closesAt: istInputToUTC(e.target.value) })}
                        className="w-full p-2 bg-white border border-slate-200 rounded-lg outline-none font-mono text-[11px]"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Duration (Mins)</label>
                  <input
                    type="number"
                    value={editingTest.durationMinutes || 15}
                    onChange={e => setEditingTest({ ...editingTest, durationMinutes: Number(e.target.value) })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Total Marks</label>
                  <input
                    type="number"
                    value={editingTest.totalMarks || 10}
                    onChange={e => setEditingTest({ ...editingTest, totalMarks: Number(e.target.value) })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Attempts Allowed</label>
                  <input
                    type="number"
                    value={editingTest.attemptsAllowed || 1}
                    onChange={e => setEditingTest({ ...editingTest, attemptsAllowed: Number(e.target.value) })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none font-mono"
                  />
                </div>
              </div>

              {editingTest.type === 'mcq' && (
                <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Negative Marking</label>
                    <input
                      type="number"
                      step="0.05"
                      value={editingTest.negativeMarking ?? 0.25}
                      onChange={e => setEditingTest({ ...editingTest, negativeMarking: Number(e.target.value) })}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg outline-none font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Reveal Answers</label>
                    <select
                      value={editingTest.revealAnswers || 'after_close'}
                      onChange={e => setEditingTest({ ...editingTest, revealAnswers: e.target.value as RevealAnswersMode })}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg outline-none font-semibold text-xs"
                    >
                      <option value="after_submit">Immediately After Submit</option>
                      <option value="after_close">Only After Exam Closes</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="font-bold text-slate-700 block mb-1">Instructions (Optional)</label>
                <textarea
                  rows={2}
                  value={editingTest.instructions || ''}
                  onChange={e => setEditingTest({ ...editingTest, instructions: e.target.value })}
                  placeholder="Exam instructions shown on candidate screen..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Publication Status</label>
                <select
                  value={editingTest.status || 'draft'}
                  onChange={e => setEditingTest({ ...editingTest, status: e.target.value as PublicationStatus })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold outline-none"
                >
                  <option value="draft">Draft (Hidden from candidates)</option>
                  <option value="published">Published (Visible)</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => { setIsTestModalOpen(false); setEditingTest(null); }}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Save Test
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: QUESTIONS MANAGER & BULK IMPORTER                                   */}
      {/* ========================================================================= */}
      {isQuestionsModalOpen && selectedTest && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-4xl w-full max-h-[92vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in">
            
            {/* Header */}
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <div className="text-xs text-slate-500 font-mono">
                  {selectedTest.type.toUpperCase()} Question Bank
                </div>
                <h3 className="font-bold text-base text-slate-900">{selectedTest.title}</h3>
              </div>

              <div className="flex items-center gap-2">
                {selectedTest.type === 'mcq' && (
                  <button
                    type="button"
                    onClick={() => setIsBulkModalOpen(true)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-2xs transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <Upload className="w-3.5 h-3.5" /> Bulk Import
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAddEmptyQuestion}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-2xs transition-colors cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Question
                </button>
                <button
                  type="button"
                  onClick={() => setIsQuestionsModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Questions List Editor */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {isLoadingQuestions ? (
                <div className="py-12 text-center text-slate-400 font-mono text-xs">Loading question bank...</div>
              ) : questionsList.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <p className="text-xs">No questions configured yet.</p>
                  <p className="text-[11px]">Click "Add Question" or "Bulk Import" to populate questions.</p>
                </div>
              ) : (
                questionsList.map((q, idx) => (
                  <div key={q.id || idx} className="p-4 rounded-xl border border-slate-200 bg-white space-y-3 shadow-2xs">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <span className="font-bold text-xs text-slate-700 font-mono">
                        Question #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuestionsList(questionsList.filter((_, i) => i !== idx))}
                        className="text-rose-600 hover:text-rose-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>

                    {selectedTest.type === 'mcq' ? (
                      <div className="space-y-3 text-xs">
                        <div>
                          <label className="font-bold text-slate-700 block mb-1">Question Prompt</label>
                          <textarea
                            rows={2}
                            value={q.questionText || ''}
                            onChange={e => {
                              const copy = [...questionsList];
                              copy[idx].questionText = e.target.value;
                              setQuestionsList(copy);
                            }}
                            placeholder="Enter MCQ question stem..."
                            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                          />
                        </div>

                        {/* Options */}
                        <div className="space-y-2">
                          <label className="font-bold text-slate-700 block">Options &amp; Correct Answer Selection</label>
                          {(q.options || []).map((opt, oIdx) => (
                            <div key={opt.id} className="flex items-center gap-2">
                              <input
                                type="radio"
                                name={`correct-${q.id || idx}`}
                                checked={q.correctOption === opt.id}
                                onChange={() => {
                                  const copy = [...questionsList];
                                  copy[idx].correctOption = opt.id;
                                  setQuestionsList(copy);
                                }}
                                className="w-4 h-4 text-indigo-600 cursor-pointer"
                                title="Set as correct answer"
                              />
                              <span className="font-bold font-mono text-slate-500 w-5">
                                {String.fromCharCode(65 + oIdx)}.
                              </span>
                              <input
                                type="text"
                                value={opt.text}
                                onChange={e => {
                                  const copy = [...questionsList];
                                  if (copy[idx].options && copy[idx].options![oIdx]) {
                                    copy[idx].options![oIdx].text = e.target.value;
                                    setQuestionsList(copy);
                                  }
                                }}
                                placeholder={`Option ${String.fromCharCode(65 + oIdx)} text...`}
                                className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                              />
                            </div>
                          ))}
                        </div>

                        <div>
                          <label className="font-bold text-slate-700 block mb-1">Explanation &amp; Solution Key</label>
                          <textarea
                            rows={2}
                            value={q.explanation || ''}
                            onChange={e => {
                              const copy = [...questionsList];
                              copy[idx].explanation = e.target.value;
                              setQuestionsList(copy);
                            }}
                            placeholder="Detailed official explanation revealed to candidates..."
                            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                          />
                        </div>
                      </div>
                    ) : (
                      // Descriptive Single Question Editor
                      <div className="space-y-3 text-xs">
                        <div>
                          <div className="flex justify-between items-center mb-1">
                            <label className="font-bold text-slate-700">Question Prompt (Max 500 chars) *</label>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {(q.prompt || '').length} / 500 chars
                            </span>
                          </div>
                          <textarea
                            rows={3}
                            maxLength={500}
                            value={q.prompt || ''}
                            onChange={e => {
                              const copy = [...questionsList];
                              copy[idx].prompt = e.target.value;
                              setQuestionsList(copy);
                            }}
                            placeholder="Descriptive exam question prompt..."
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none leading-relaxed"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="font-bold text-slate-700 block mb-1">Marks (10 or 15)</label>
                            <select
                              value={q.marks || 15}
                              onChange={e => {
                                const copy = [...questionsList];
                                copy[idx].marks = Number(e.target.value);
                                setQuestionsList(copy);
                              }}
                              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-semibold"
                            >
                              <option value={10}>10 Marks (400 Words Limit)</option>
                              <option value={15}>15 Marks (600 Words Limit)</option>
                            </select>
                          </div>
                          <div>
                            <label className="font-bold text-slate-700 block mb-1">Syllabus Tag</label>
                            <select
                              value={q.syllabusTag || 'ESI'}
                              onChange={e => {
                                const copy = [...questionsList];
                                copy[idx].syllabusTag = e.target.value as any;
                                setQuestionsList(copy);
                              }}
                              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg outline-none font-semibold"
                            >
                              <option value="ESI">ESI</option>
                              <option value="FM">FM</option>
                              <option value="English">English</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="font-bold text-slate-700 block mb-1">Reference Model Answer Outline (Hidden from Candidates)</label>
                          <textarea
                            rows={3}
                            value={q.modelAnswer || ''}
                            onChange={e => {
                              const copy = [...questionsList];
                              copy[idx].modelAnswer = e.target.value;
                              setQuestionsList(copy);
                            }}
                            placeholder="Key points, frameworks, and structural dimensions..."
                            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-mono">
                Total Questions: {questionsList.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsQuestionsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveQuestionsList}
                  className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  Save Question Bank
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: BULK MCQ IMPORT WITH PREVIEW TABLE                                  */}
      {/* ========================================================================= */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-3xl w-full max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in">
            
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-bold text-base text-slate-900">Bulk MCQ Questions Importer</h3>
                <p className="text-xs text-slate-500">Paste JSON array or plain text questions with Options A-D and Answer keys</p>
              </div>
              <button
                type="button"
                onClick={() => setIsBulkModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 flex-1 overflow-y-auto space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Input Format (Supported: Text with Q:, A), B), Answer:, Exp: or JSON Array)
                </label>
                <textarea
                  rows={8}
                  value={bulkRawText}
                  onChange={e => setBulkRawText(e.target.value)}
                  placeholder={`Example plain text format:\n\nQ: Under Section 45ZB of RBI Act, how many members constitute the MPC?\nA) Four members\nB) Six members\nC) Eight members\nD) Five members\nAnswer: B\nExplanation: MPC consists of 6 members (3 RBI + 3 Government).`}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs leading-relaxed outline-none"
                />
              </div>

              {/* Validation & Preview Output */}
              {bulkPreviewData && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 font-mono">
                      Validation Preview: {bulkPreviewData.totalParsed} Questions Found
                    </span>
                    {bulkPreviewData.errorsCount > 0 ? (
                      <span className="text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full font-bold">
                        {bulkPreviewData.errorsCount} Errors Flagged
                      </span>
                    ) : (
                      <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-bold">
                        All Valid &amp; Ready to Commit
                      </span>
                    )}
                  </div>

                  {bulkPreviewData.errors?.length > 0 && (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl space-y-1 text-rose-800">
                      {bulkPreviewData.errors.map((err: any, eIdx: number) => (
                        <div key={eIdx}>Row {err.row}: {err.error}</div>
                      ))}
                    </div>
                  )}

                  {/* Preview Cards */}
                  <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                    {bulkPreviewData.preview?.map((q: any, qIdx: number) => (
                      <div key={qIdx} className="p-3 bg-white space-y-1">
                        <div className="font-bold text-slate-800">Q{qIdx + 1}: {q.questionText}</div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          Options: {q.options?.map((o: any) => o.text).join(' | ')}
                        </div>
                        <div className="text-[11px] text-emerald-700 font-mono">
                          Answer: {q.correctOption} {q.explanation && `| Exp: ${q.explanation}`}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleParseBulk(false)}
                disabled={isParsingBulk || !bulkRawText.trim()}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-200 hover:bg-slate-300 rounded-xl transition-colors cursor-pointer"
              >
                {isParsingBulk ? 'Validating...' : 'Validate & Preview'}
              </button>

              <button
                type="button"
                onClick={() => handleParseBulk(true)}
                disabled={isParsingBulk || !bulkPreviewData || bulkPreviewData.errorsCount > 0}
                className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-40"
              >
                Commit Questions to Test
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: TEST STATS & ACCURACY ANALYTICS                                    */}
      {/* ========================================================================= */}
      {isStatsModalOpen && selectedTest && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-2xl w-full max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in">
            
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-bold text-base text-slate-900">{selectedTest.title}</h3>
                <p className="text-xs text-slate-500 font-mono">Candidate Performance Analytics</p>
              </div>
              <button
                type="button"
                onClick={() => setIsStatsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 flex-1 overflow-y-auto space-y-6 text-xs">
              {isLoadingStats ? (
                <div className="py-12 text-center text-slate-400 font-mono">Calculating metrics...</div>
              ) : !testStats || testStats.totalAttempts === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  No candidate attempts recorded for this test yet.
                </div>
              ) : (
                <>
                  {/* Summary Metric Cards */}
                  <div className="grid grid-cols-4 gap-3 text-center">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="text-lg font-bold text-slate-900">{testStats.totalAttempts}</div>
                      <div className="text-[10px] text-slate-500 font-mono uppercase">Attempts</div>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="text-lg font-bold text-indigo-600">{testStats.averageScore}</div>
                      <div className="text-[10px] text-slate-500 font-mono uppercase">Avg Score</div>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="text-lg font-bold text-emerald-600">{testStats.highestScore}</div>
                      <div className="text-[10px] text-slate-500 font-mono uppercase">Highest</div>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="text-lg font-bold text-slate-700">{Math.floor(testStats.averageTimeSeconds / 60)}m</div>
                      <div className="text-[10px] text-slate-500 font-mono uppercase">Avg Time</div>
                    </div>
                  </div>

                  {/* Question Accuracy Breakdown for MCQs */}
                  {testStats.questionAccuracy && testStats.questionAccuracy.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-bold text-slate-800 font-mono text-xs uppercase tracking-wider">
                        Question Accuracy Rate (% Correct)
                      </h4>
                      <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
                        {testStats.questionAccuracy.map((qa, qIdx) => (
                          <div key={qa.questionId} className="p-3 flex items-center justify-between gap-4 bg-white">
                            <div className="space-y-0.5 max-w-md">
                              <span className="font-bold text-slate-800">Q{qIdx + 1}: </span>
                              <span className="text-slate-600 line-clamp-1">{qa.questionText}</span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    qa.correctPercent >= 70 ? 'bg-emerald-500' :
                                    qa.correctPercent >= 40 ? 'bg-amber-500' : 'bg-rose-500'
                                  }`}
                                  style={{ width: `${qa.correctPercent}%` }}
                                />
                              </div>
                              <span className="font-bold font-mono text-xs w-10 text-right">
                                {qa.correctPercent}%
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 text-right">
              <button
                type="button"
                onClick={() => setIsStatsModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: DEDICATED SCHEDULE TEST MODAL                                      */}
      {/* ========================================================================= */}
      {isScheduleModalOpen && schedulingTest && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form 
            onSubmit={handleSaveSchedule} 
            className="max-w-xl w-full bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in"
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Schedule Test</h3>
                  <p className="text-xs text-slate-500 font-mono truncate max-w-sm">
                    {schedulingTest.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setIsScheduleModalOpen(false); setSchedulingTest(null); }}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
              {/* Current Status Pill */}
              {(() => {
                const liveState = computeTestLiveState(
                  schedulingTest.status,
                  schedulingTest.scheduleMode,
                  schedulingTest.opensAt,
                  schedulingTest.closesAt
                );
                return (
                  <div className={`p-3 rounded-xl border flex items-center justify-between ${
                    liveState === 'upcoming' ? 'bg-blue-50 border-blue-200 text-blue-900' :
                    liveState === 'live' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' :
                    liveState === 'closed' ? 'bg-slate-100 border-slate-200 text-slate-700' :
                    'bg-amber-50 border-amber-200 text-amber-900'
                  }`}>
                    <div className="flex items-center gap-2">
                      <span className="font-bold uppercase font-mono text-[10px] px-2 py-0.5 rounded-md bg-white border">
                        Current: {liveState}
                      </span>
                      <span className="font-medium">
                        {liveState === 'upcoming' && schedulingTest.opensAt ? (
                          `Unlocks on ${formatToIST(schedulingTest.opensAt)}`
                        ) : liveState === 'live' ? (
                          'Active and accessible to candidates right now'
                        ) : liveState === 'closed' ? (
                          'Closed for submissions'
                        ) : (
                          'Draft (Publish to enable access)'
                        )}
                      </span>
                    </div>
                  </div>
                );
              })()}

              {/* Schedule Mode Radio Cards */}
              <div className="space-y-2">
                <label className="font-bold text-slate-700 block">Choose Scheduling Mode</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setScheduleModeChoice('scheduled')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      scheduleModeChoice === 'scheduled'
                        ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-600/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-slate-900 mb-1">
                      <Calendar className="w-4 h-4 text-blue-600" />
                      <span>Live on Scheduled Date</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      Test stays locked until the scheduled date and time, then opens automatically.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScheduleModeChoice('always')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      scheduleModeChoice === 'always'
                        ? 'border-emerald-600 bg-emerald-50/50 ring-2 ring-emerald-600/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-slate-900 mb-1">
                      <Clock className="w-4 h-4 text-emerald-600" />
                      <span>Always Live (On-Demand)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      Test is available 24/7 anytime candidates wish to attempt it.
                    </p>
                  </button>
                </div>
              </div>

              {/* When Scheduled Date is Active */}
              {scheduleModeChoice === 'scheduled' && (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
                  {/* Start Date & Time (IST) */}
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 flex items-center justify-between">
                      <span>Scheduled Start Date &amp; Time (Indian Standard Time - IST) *</span>
                      {scheduledOpensAt && (
                        <span className="text-[10px] text-blue-700 font-mono font-normal">
                          IST: {formatToIST(scheduledOpensAt)}
                        </span>
                      )}
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={utcToISTInput(scheduledOpensAt)}
                      onChange={e => setScheduledOpensAt(istInputToUTC(e.target.value))}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none font-mono text-xs focus:border-blue-600"
                    />
                  </div>

                  {/* Quick Preset Buttons */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-600 block">
                      Quick IST Presets:
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSetQuickPreset('hour')}
                        className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-mono font-medium transition-colors cursor-pointer"
                      >
                        +1 Hour from now
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetQuickPreset('tomorrow_morning')}
                        className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-mono font-medium transition-colors cursor-pointer"
                      >
                        Tomorrow 10:00 AM IST
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetQuickPreset('tomorrow_evening')}
                        className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-mono font-medium transition-colors cursor-pointer"
                      >
                        Tomorrow 8:00 PM IST
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetQuickPreset('sunday')}
                        className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-mono font-medium transition-colors cursor-pointer"
                      >
                        This Sunday 10:00 AM IST
                      </button>
                    </div>
                  </div>

                  {/* Optional Closes At */}
                  <div className="space-y-1 pt-2 border-t border-slate-200">
                    <label className="font-bold text-slate-700 flex items-center justify-between">
                      <span>Closing Date &amp; Time (IST - Optional)</span>
                      {scheduledClosesAt && (
                        <span className="text-[10px] text-slate-500 font-mono font-normal">
                          IST: {formatToIST(scheduledClosesAt)}
                        </span>
                      )}
                    </label>
                    <input
                      type="datetime-local"
                      value={utcToISTInput(scheduledClosesAt)}
                      onChange={e => setScheduledClosesAt(istInputToUTC(e.target.value))}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none font-mono text-xs focus:border-blue-600"
                    />
                    <p className="text-[10px] text-slate-400">
                      Leave empty to keep test active indefinitely after the scheduled live start date.
                    </p>
                  </div>

                  {/* Candidate Protection Note */}
                  <div className="p-3 bg-blue-100/60 rounded-xl border border-blue-200 text-[11px] text-blue-900 space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-blue-700" />
                      Candidate Access Policy
                    </div>
                    <p className="text-blue-800 leading-relaxed">
                      Candidates will see this test marked as <strong>UPCOMING</strong> with a countdown timer. Questions, prompts, and exam terminals remain strictly locked and blocked on the server until the scheduled date and time.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => { setIsScheduleModalOpen(false); setSchedulingTest(null); }}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingSchedule}
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                {isSavingSchedule ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Saving Schedule...</span>
                  </>
                ) : (
                  <>
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Apply Schedule</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
