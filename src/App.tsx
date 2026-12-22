/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  getUsers, 
  saveUsers, 
  getAttempts, 
  saveAttempts, 
  getAnnouncements, 
  saveAnnouncements, 
  getRoadmap, 
  saveRoadmap, 
  getUpdates, 
  initializeDatabase,
  getDrafts,
  saveDrafts,
  Draft,
  syncWithServer,
  getPresetQuestions,
  savePresetQuestions,
  getSessionUser,
  setSessionUser,
  subscribeToFirestore,
  syncDirectFromFirestore,
  getPrecisPassages,
  savePrecisPassages,
  discardDraft,
  deleteAttemptInFirestore
} from './utils/storage';
import { User, Attempt, Announcement, RoadmapItem, SystemUpdate, Role, PresetQuestion, PrecisPassage, TestContext } from './types';
import { countWords } from './utils/wordCounter';

// Views
import HomeView from './components/HomeView';
import LoginView from './components/LoginView';
import DashboardView from './components/DashboardView';
import ExamInstructionsScreen from './components/ExamInstructionsScreen';
import ExamEngine from './components/ExamEngine';
import AdminPanel from './components/AdminPanel';
import PrecisEvaluationModal from './components/PrecisEvaluationModal';
import MCQExamEngine from './components/test-series/MCQExamEngine';

export default function App() {
  
  // App-level data states
  const [users, setUsers] = useState<User[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [roadmap, setRoadmap] = useState<RoadmapItem[]>([]);
  const [updates, setUpdates] = useState<SystemUpdate[]>([]);
  const [presetQuestions, setPresetQuestions] = useState<PresetQuestion[]>([]);
  const [precisPassages, setPrecisPassages] = useState<PrecisPassage[]>(() => {
    try {
      return getPrecisPassages();
    } catch {
      return [];
    }
  });

  // Modal for immediate précis post-submission audit
  const [newlySubmittedPrecisAttempt, setNewlySubmittedPrecisAttempt] = useState<Attempt | null>(null);
  
  // MCQ Exam active session
  const [activeMCQExam, setActiveMCQExam] = useState<any | null>(null);

  // Authentication & View coordination states with refresh persistence
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      return getSessionUser();
    } catch {
      return null;
    }
  });

  const [currentView, setCurrentView] = useState<'home' | 'login' | 'dashboard' | 'instructions' | 'exam' | 'admin'>(() => {
    try {
      const savedUser = getSessionUser();
      const savedView = localStorage.getItem('rbi_gradeb_current_view') as any;
      if (savedUser) {
        if (savedView === 'instructions') return 'instructions';
        if (savedView === 'exam') return 'exam';
        if (savedView === 'admin' && savedUser.role === Role.ADMIN) return 'admin';
        if (savedView === 'dashboard') return 'dashboard';
        if (savedView === 'home') return 'home';
        return savedUser.role === Role.ADMIN ? 'admin' : 'dashboard';
      } else {
        if (savedView === 'login') return 'login';
        return 'home';
      }
    } catch {
      return 'home';
    }
  });
  
  // Active exam terminal session state with refresh persistence
  const [activeExam, setActiveExam] = useState<{
    question: string;
    marks: number;
    tag: string;
    initialAnswer: string;
    initialElapsed: number;
    candidateName?: string;
    enableFullscreen?: boolean;
    isFreeStyle?: boolean;
    isFreeWords?: boolean;
    isPrecis?: boolean;
    passageText?: string;
    passageTitle?: string;
    passageSource?: 'custom' | 'library';
    precisTargetWords?: number;
    precisMinWords?: number;
    precisMaxWords?: number;
    durationMinutes?: number;
    testContext?: TestContext;
  } | null>(() => {
    try {
      const savedUser = getSessionUser();
      const savedExamStr = localStorage.getItem('rbi_gradeb_active_exam');
      if (savedExamStr) {
        const parsed = JSON.parse(savedExamStr);
        if (parsed && parsed.question) return parsed;
      }
      if (savedUser) {
        const drafts = getDrafts();
        const d = drafts[savedUser.id];
        if (d && d.question) {
          return {
            question: d.question,
            marks: d.marks,
            tag: d.tag || 'ESI',
            initialAnswer: d.answer || '',
            initialElapsed: d.elapsedSeconds || 0,
            candidateName: d.candidateName || savedUser.name || 'Candidate'
          };
        }
      }
    } catch (e) {
      console.warn('Could not restore initial active exam session:', e);
    }
    return null;
  });

  // Recovery Draft state
  const [userDraft, setUserDraft] = useState<Draft | null>(() => {
    try {
      const savedUser = getSessionUser();
      if (savedUser) {
        const drafts = getDrafts();
        return drafts[savedUser.id] || null;
      }
    } catch {}
    return null;
  });

  // Helper to change and persist view
  const navigateView = (view: 'home' | 'login' | 'dashboard' | 'instructions' | 'exam' | 'admin' | 'admin-login', authUser?: User | null) => {
    if (view === 'admin-login') {
      setCurrentView('login');
      try {
        localStorage.setItem('rbi_gradeb_current_view', 'login');
      } catch {}
      return;
    }

    const activeUser = authUser !== undefined ? authUser : (currentUser || getSessionUser());
    const isProtected = view === 'dashboard' || view === 'admin' || view === 'instructions' || view === 'exam';

    const targetView = (!activeUser && isProtected)
      ? 'login'
      : view;
    setCurrentView(targetView);
    try {
      localStorage.setItem('rbi_gradeb_current_view', targetView);
    } catch (e) {
      console.warn('Failed to persist current view in localStorage:', e);
    }
  };

  // Safety fallback redirect if view requires auth or active exam session
  useEffect(() => {
    if (currentView === 'exam' && (!currentUser || !activeExam)) {
      navigateView(currentUser ? 'dashboard' : 'home');
    } else if ((currentView === 'dashboard' || currentView === 'admin' || currentView === 'instructions') && !currentUser) {
      navigateView('login');
    }
  }, [currentView, currentUser, activeExam]);

  // Initialize DB on mount, restore multi-year persistent session, and establish live Firestore & server sync
  useEffect(() => {
    initializeDatabase();
    
    // Read databases from cached local storage
    const loadCache = () => {
      const allUsers = getUsers();
      setUsers(allUsers);
      setAttempts(getAttempts());
      setAnnouncements(getAnnouncements());
      setRoadmap(getRoadmap());
      setUpdates(getUpdates());
      setPresetQuestions(getPresetQuestions());
      setPrecisPassages(getPrecisPassages());

      // Restore multi-year persistent session if user hasn't explicitly logged out
      const savedUser = getSessionUser();
      if (savedUser) {
        const freshUserDoc = allUsers.find(u => u.id === savedUser.id || u.username.toLowerCase() === savedUser.username.toLowerCase());
        if (freshUserDoc && freshUserDoc.isActive) {
          setCurrentUser(freshUserDoc);
          setSessionUser(freshUserDoc);
        } else if (freshUserDoc && !freshUserDoc.isActive) {
          // User was banned or deactivated in real-time
          setCurrentUser(null);
          setSessionUser(null);
          setActiveExam(null);
          try {
            localStorage.removeItem('rbi_gradeb_active_exam');
            localStorage.setItem('rbi_gradeb_current_view', 'home');
          } catch {}
          setCurrentView('home');
        }
      }
    };

    loadCache();
    
    // Direct instant Firestore sync
    syncDirectFromFirestore()
      .then(() => loadCache())
      .catch(err => console.warn('Mount direct firestore sync:', err));

    // Subscribe to real-time Firestore database updates across devices
    const unsubscribeFirestore = subscribeToFirestore(loadCache);

    // Immediate server-to-cache sync
    syncWithServer()
      .then(() => loadCache())
      .catch(err => console.error('Initial central server sync failed:', err));

    // Gentle background syncing interval (every 60s as fallback, Firestore handles real-time)
    const interval = setInterval(() => {
      syncWithServer()
        .then(() => loadCache())
        .catch(err => console.error('Background central server sync failed:', err));
    }, 60000);

    // Handle session expiration (401 from API)
    const handleAuthExpired = () => {
      setCurrentUser(null);
      setSessionUser(null);
      setActiveExam(null);
      navigateView('login', null);
    };
    window.addEventListener('auth:expired', handleAuthExpired);

    return () => {
      unsubscribeFirestore();
      clearInterval(interval);
      window.removeEventListener('auth:expired', handleAuthExpired);
    };
  }, []);

  // Sync draft check when currentUser changes
  useEffect(() => {
    if (currentUser) {
      const drafts = getDrafts();
      const draft = drafts[currentUser.id];
      if (draft) {
        setUserDraft(draft);
      } else {
        setUserDraft(null);
      }
    } else {
      setUserDraft(null);
    }
  }, [currentUser]);

  // Auth actions
  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setSessionUser(user); // Persists session indefinitely in localStorage until explicit logout or clear
    if (user.role === Role.ADMIN) {
      navigateView('admin', user);
    } else {
      navigateView('dashboard', user);
    }
  };

  const handleLogout = () => {
    if (currentUser) {
      discardDraft(currentUser.id);
    }
    setCurrentUser(null);
    setSessionUser(null); // Explicitly clears the persistent login session
    setActiveExam(null);
    try {
      localStorage.removeItem('rbi_gradeb_active_exam');
    } catch {}
    navigateView('home', null);
  };

  // Student dashboard actions: Start Practice
  const handleStartPractice = (question: string, marks: 10 | 15, tag: string, options?: { isFreeStyle?: boolean; isFreeWords?: boolean }) => {
    const newExam = {
      question,
      marks,
      tag,
      initialAnswer: '',
      initialElapsed: 0,
      candidateName: currentUser?.name || 'Candidate',
      isFreeStyle: options?.isFreeStyle,
      isFreeWords: options?.isFreeWords
    };
    setActiveExam(newExam);
    try {
      localStorage.setItem('rbi_gradeb_active_exam', JSON.stringify(newExam));
    } catch {}
    navigateView('instructions');
  };

  // Student dashboard actions: Start Précis Practice
  const handleStartPrecisPractice = (config: {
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
  }) => {
    const newExam = {
      question: config.question,
      marks: config.marks,
      tag: config.tag,
      initialAnswer: '',
      initialElapsed: 0,
      candidateName: currentUser?.name || 'Candidate',
      isPrecis: true,
      passageText: config.passageText,
      passageTitle: config.passageTitle,
      passageSource: config.passageSource,
      precisTargetWords: config.precisTargetWords,
      precisMinWords: config.precisMinWords,
      precisMaxWords: config.precisMaxWords,
      durationMinutes: config.durationMinutes
    };
    setActiveExam(newExam);
    try {
      localStorage.setItem('rbi_gradeb_active_exam', JSON.stringify(newExam));
    } catch {}
    navigateView('instructions');
  };

  // Ready to begin from Instructions screen
  const handleReadyToBegin = (customCandidateName: string, enableFullscreen: boolean) => {
    if (!activeExam) return;
    const finalName = customCandidateName.trim() || currentUser?.name || 'Candidate';
    const updated = {
      ...activeExam,
      candidateName: finalName,
      enableFullscreen
    };
    setActiveExam(updated);
    try {
      localStorage.setItem('rbi_gradeb_active_exam', JSON.stringify(updated));
    } catch {}
    navigateView('exam');
  };

  // Draft Autosave helper
  const handleAutosaveDraft = (answer: string, elapsedSeconds: number) => {
    if (!currentUser || !activeExam) return;
    
    const drafts = getDrafts();
    drafts[currentUser.id] = {
      question: activeExam.question,
      marks: activeExam.marks,
      answer,
      elapsedSeconds,
      tag: activeExam.tag,
      candidateName: activeExam.candidateName || currentUser.name || 'Candidate'
    };
    saveDrafts(drafts);

    // Keep active exam snapshot in sync for reload
    const examSnapshot = {
      ...activeExam,
      question: activeExam.question,
      marks: activeExam.marks,
      tag: activeExam.tag,
      initialAnswer: answer,
      initialElapsed: elapsedSeconds,
      candidateName: activeExam.candidateName || currentUser.name || 'Candidate'
    };
    try {
      localStorage.setItem('rbi_gradeb_active_exam', JSON.stringify(examSnapshot));
    } catch {}
    
    // Update local state to avoid recovery banner appearing while playing
    setUserDraft(drafts[currentUser.id]);
  };

  // Recover active draft action
  const handleResumeDraft = () => {
    if (!currentUser || !userDraft) return;
    
    const resumed = {
      question: userDraft.question,
      marks: userDraft.marks,
      tag: userDraft.tag,
      initialAnswer: userDraft.answer,
      initialElapsed: userDraft.elapsedSeconds,
      candidateName: userDraft.candidateName || currentUser.name || 'Candidate'
    };
    setActiveExam(resumed);
    try {
      localStorage.setItem('rbi_gradeb_active_exam', JSON.stringify(resumed));
    } catch {}
    navigateView('instructions');
  };

  // Discard draft
  const handleDiscardDraft = () => {
    if (!currentUser) return;
    discardDraft(currentUser.id);
    setUserDraft(null);
    setActiveExam(null);
  };

  // Exam Engine events: Cancel (returns to dashboard, draft remains)
  const handleCancelExam = () => {
    try {
      localStorage.removeItem('rbi_gradeb_active_exam');
    } catch {}
    setActiveExam(null);
    navigateView('dashboard');
    // Refresh userDraft state
    if (currentUser) {
      const drafts = getDrafts();
      setUserDraft(drafts[currentUser.id] || null);
    }
  };

  // Exam Engine events: Submit exam (record writing attempt, persistent save, clear active draft)
  const handleExamSubmit = async (
    answer: string,
    timeSeconds: number,
    wpm: number,
    precisMetadata?: any,
    clientMeta?: any,
    sessionId?: string
  ): Promise<{ counted: boolean; integrityWarning: boolean; blocked?: boolean }> => {
    if (!currentUser || !activeExam) return { counted: false, integrityWarning: false };

    const finalStudentName = activeExam.candidateName?.trim() || currentUser.name || 'Candidate';
    const computedWordCount = countWords(answer);

    const newAttempt: Attempt & { sessionId?: string } = {
      id: `attempt-${Date.now()}`,
      userId: currentUser.id,
      studentName: finalStudentName,
      question: activeExam.question,
      marks: (activeExam.marks as any) || 15,
      answer,
      wordCount: computedWordCount,
      timeTakenSeconds: timeSeconds,
      submittedAt: new Date().toISOString(),
      tag: activeExam.tag,
      wpm,
      attemptType: activeExam.isPrecis ? ('precis' as const) : ('standard' as const),
      passageTitle: activeExam.passageTitle,
      passageSource: activeExam.passageSource,
      passageText: activeExam.passageText,
      passageWordCount: activeExam.passageText ? countWords(activeExam.passageText) : undefined,
      precisTargetWords: activeExam.precisTargetWords,
      precisMinWords: activeExam.precisMinWords,
      precisMaxWords: activeExam.precisMaxWords,
      copiedWordsCount: precisMetadata?.copiedWordsCount,
      copiedPercentage: precisMetadata?.copiedPercentage,
      copiedPhrases: precisMetadata?.copiedPhrases,
      clientMeta,
      ...(sessionId ? { sessionId } : {}),
      ...(activeExam.testContext ? {
        testId: activeExam.testContext.testId,
        courseId: activeExam.testContext.courseId,
        chapterId: activeExam.testContext.chapterId,
        testType: 'descriptive' as const,
        testTitle: activeExam.testContext.testTitle
      } : {})
    };

    let serverVerdict = { counted: true, integrityWarning: false };

    // Send attempt to server
    try {
      const res = await fetch('/api/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([newAttempt])
      });

      if (res.ok) {
        const data = await res.json();
        serverVerdict = {
          counted: data.counted ?? true,
          integrityWarning: data.integrityWarning ?? false
        };
      }
    } catch (e) {
      console.warn('Network error saving attempt to server:', e);
    }

    newAttempt.counted = serverVerdict.counted;

    // Save to persistent logs
    const updatedAttempts = [...attempts, newAttempt];
    setAttempts(updatedAttempts);
    saveAttempts(updatedAttempts);

    // Increment candidate statistics counter
    const updatedUsers = users.map(u => {
      if (u.id === currentUser.id) {
        return { ...u, totalAttempts: (u.totalAttempts || 0) + 1 };
      }
      return u;
    });
    setUsers(updatedUsers);
    saveUsers(updatedUsers);

    // Permanently discard active draft on submission
    discardDraft(currentUser.id);
    setUserDraft(null);

    const wasPrecis = !!activeExam.isPrecis;

    // Navigate directly to dashboard if no integrity warning modal to show
    if (!serverVerdict.integrityWarning) {
      setActiveExam(null);
      navigateView('dashboard');
      if (wasPrecis) {
        setNewlySubmittedPrecisAttempt(newAttempt);
      }
    }

    return serverVerdict;
  };

  // Database operations from Admin console
  const handleSaveUsers = (newUsers: User[]) => {
    setUsers(newUsers);
    saveUsers(newUsers);
  };

  const handleSaveAnnouncements = (newAnn: Announcement[]) => {
    setAnnouncements(newAnn);
    saveAnnouncements(newAnn);
  };

  const handleSaveRoadmap = (newRoad: RoadmapItem[]) => {
    setRoadmap(newRoad);
    saveRoadmap(newRoad);
  };

  const handleSavePresetQuestions = (newQuestions: PresetQuestion[]) => {
    setPresetQuestions(newQuestions);
    savePresetQuestions(newQuestions);
  };

  const handleSavePrecisPassages = (newPassages: PrecisPassage[]) => {
    setPrecisPassages(newPassages);
    savePrecisPassages(newPassages);
  };

  const handleDeleteAttempt = async (id: string) => {
    const updated = attempts.filter(a => a.id !== id);
    setAttempts(updated);
    await deleteAttemptInFirestore(id);
    saveAttempts(updated);
  };

  return (
    <div id="app-view-orchestrator" className="min-h-screen bg-slate-100 selection:bg-blue-800 selection:text-white">
      {/* 
        Views Coordinator 
      */}
      {currentView === 'home' && (
        <HomeView
          onNavigate={(v) => navigateView(v as any)}
          announcements={announcements}
          roadmap={roadmap}
          updates={updates}
          isLoggedIn={currentUser !== null}
          accessMode="login"
        />
      )}

      {currentView === 'login' && (
        <LoginView
          onLoginSuccess={handleLoginSuccess}
          onNavigate={(v) => navigateView(v as any)}
          users={users}
        />
      )}

      {currentView === 'dashboard' && currentUser && (
        <DashboardView
          currentUser={currentUser}
          onLogout={handleLogout}
          onStartPractice={handleStartPractice}
          onStartPrecisPractice={handleStartPrecisPractice}
          attempts={attempts}
          onDeleteAttempt={handleDeleteAttempt}
          announcements={announcements}
          presetQuestions={presetQuestions}
          precisPassages={precisPassages}
          onNavigateToRoadmap={() => {
            navigateView('home');
            setTimeout(() => {
              const el = document.getElementById('updates-roadmap-section');
              el?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
          }}
          activeDraft={userDraft}
          onResumeDraft={handleResumeDraft}
          onDiscardDraft={handleDiscardDraft}
          onLaunchMCQ={(testData) => {
            setActiveMCQExam(testData);
          }}
          onLaunchDescriptive={(context, prompt, marks, tag) => {
            setActiveExam({
              question: prompt,
              marks,
              tag,
              candidateName: currentUser.name || 'Candidate',
              initialAnswer: '',
              initialElapsed: 0,
              durationMinutes: context.durationMinutes,
              testContext: context
            });
            navigateView('instructions');
          }}
          onGuestRenamed={(updatedUser) => {
            setCurrentUser(updatedUser);
            setSessionUser(updatedUser);
            setUsers((prev) =>
              prev.map((u) => (u.id === updatedUser.id ? { ...u, ...updatedUser } : u))
            );
          }}
        />
      )}

      {/* Standalone MCQ Examination Engine */}
      {activeMCQExam && currentUser && (
        <div className="fixed inset-0 z-50 bg-[#F4F6F9] overflow-auto">
          <MCQExamEngine
            testId={activeMCQExam.testId}
            testTitle={activeMCQExam.testTitle}
            durationMinutes={activeMCQExam.durationMinutes}
            totalMarks={activeMCQExam.totalMarks}
            negativeMarking={activeMCQExam.negativeMarking}
            candidateName={currentUser.name || 'Candidate'}
            userId={currentUser.id}
            attemptId={activeMCQExam.attemptId}
            startedAt={activeMCQExam.startedAt}
            initialAnswers={activeMCQExam.initialAnswers || {}}
            initialMarkedForReview={activeMCQExam.initialMarkedForReview || {}}
            questions={activeMCQExam.questions || []}
            instructions={activeMCQExam.instructions}
            onExit={() => setActiveMCQExam(null)}
            onSubmitComplete={() => {}}
          />
        </div>
      )}

      {currentView === 'instructions' && activeExam && (
        <ExamInstructionsScreen
          marks={activeExam.marks as any}
          tag={activeExam.tag}
          question={activeExam.question}
          isFreeStyle={activeExam.isFreeStyle}
          isFreeWords={activeExam.isFreeWords}
          defaultCandidateName={activeExam.candidateName || currentUser?.name || 'Candidate'}
          onCancel={handleCancelExam}
          onReadyToBegin={handleReadyToBegin}
        />
      )}

      {currentView === 'exam' && currentUser && activeExam && (
        <ExamEngine
          userId={currentUser.id}
          question={activeExam.question}
          marks={activeExam.marks}
          tag={activeExam.tag}
          isFreeStyle={activeExam.isFreeStyle}
          isFreeWords={activeExam.isFreeWords}
          candidateName={activeExam.candidateName || currentUser.name || 'Candidate'}
          initialEnableFullscreen={activeExam.enableFullscreen ?? false}
          initialDraftAnswer={activeExam.initialAnswer}
          initialElapsedSeconds={activeExam.initialElapsed}
          onCancel={handleCancelExam}
          onSubmit={handleExamSubmit}
          onAutosaveDraft={handleAutosaveDraft}
          isPrecis={activeExam.isPrecis}
          passageText={activeExam.passageText}
          passageTitle={activeExam.passageTitle}
          passageSource={activeExam.passageSource}
          precisTargetWords={activeExam.precisTargetWords}
          precisMinWords={activeExam.precisMinWords}
          precisMaxWords={activeExam.precisMaxWords}
          durationMinutes={activeExam.durationMinutes}
          testContext={activeExam.testContext}
        />
      )}

      {currentView === 'admin' && currentUser && (
        <AdminPanel
          currentUser={currentUser}
          onLogout={handleLogout}
          users={users}
          onSaveUsers={handleSaveUsers}
          attempts={attempts}
          onDeleteAttempt={handleDeleteAttempt}
          announcements={announcements}
          onSaveAnnouncements={handleSaveAnnouncements}
          roadmap={roadmap}
          onSaveRoadmap={handleSaveRoadmap}
          presetQuestions={presetQuestions}
          onSavePresetQuestions={handleSavePresetQuestions}
          precisPassages={precisPassages}
          onSavePrecisPassages={handleSavePrecisPassages}
        />
      )}

      {/* Précis Immediate Post-Submission Audit & Master AI Prompt Modal */}
      {newlySubmittedPrecisAttempt && (
        <PrecisEvaluationModal
          isOpen={!!newlySubmittedPrecisAttempt}
          onClose={() => setNewlySubmittedPrecisAttempt(null)}
          attempt={newlySubmittedPrecisAttempt}
        />
      )}

    </div>
  );
}
