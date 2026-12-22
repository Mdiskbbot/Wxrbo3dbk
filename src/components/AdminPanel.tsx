/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Users, 
  History, 
  Megaphone, 
  BarChart3, 
  Map, 
  Plus, 
  Trash2, 
  Edit, 
  RefreshCw, 
  ShieldCheck, 
  FileText, 
  UserPlus, 
  Ban, 
  CheckCircle, 
  Lock, 
  Cloud,
  TrendingUp,
  Cpu,
  Download,
  Key,
  Sparkles,
  Copy,
  Check,
  Mail,
  ShieldAlert,
  Clock,
  CheckCircle2,
  XCircle,
  UserCheck,
  BookOpen,
  AlertTriangle,
  BellRing,
  Menu,
  X,
  ChevronDown,
  ChevronUp,
  PanelLeftClose,
  PanelLeft,
  LogOut,
  Search,
  Filter,
  Layers,
  Award,
  Upload,
  Globe
} from 'lucide-react';
import BulkQuestionImportModal from './BulkQuestionImportModal';
import { User, Attempt, Announcement, RoadmapItem, Role, PresetQuestion, UnlockCode, PrecisPassage, UserActivity, IntegrityFlag, UnblockAppeal, AppealQuestion } from '../types';
import AdminPrecisPassagesTab from './AdminPrecisPassagesTab';
import AdminNoticeTab from './AdminNoticeTab';
import AdminLoginActivityTab from './AdminLoginActivityTab';
import AdminTestSeries from './test-series/AdminTestSeries';
import AdminRanksTab from './AdminRanksTab';
import AiEvaluationAdminTab from './AiEvaluationAdminTab';
import { generateAttemptPDF } from '../utils/pdfGenerator';
import { generateAttemptDOCX } from '../utils/docxGenerator';
import { 
  getUnlockCodes, 
  saveUnlockCodes,
  approveCandidateUser,
  rejectCandidateUser,
  deleteUserInFirestore,
  deleteAttemptInFirestore,
  deleteUnlockCodeInFirestore,
  deleteQuestionInFirestore,
  deleteAnnouncementInFirestore,
  deleteRoadmapInFirestore
} from '../utils/storage';
import BrandLogo from './BrandLogo';

interface AdminPanelProps {
  currentUser: User;
  onLogout: () => void;
  users: User[];
  onSaveUsers: (users: User[]) => void;
  attempts: Attempt[];
  onDeleteAttempt: (id: string) => void;
  announcements: Announcement[];
  onSaveAnnouncements: (ann: Announcement[]) => void;
  roadmap: RoadmapItem[];
  onSaveRoadmap: (roadmap: RoadmapItem[]) => void;
  presetQuestions: PresetQuestion[];
  onSavePresetQuestions: (questions: PresetQuestion[]) => void;
  precisPassages?: PrecisPassage[];
  onSavePrecisPassages?: (passages: PrecisPassage[]) => void;
}

export default function AdminPanel({
  currentUser,
  onLogout,
  users,
  onSaveUsers,
  attempts,
  onDeleteAttempt,
  announcements,
  onSaveAnnouncements,
  roadmap,
  onSaveRoadmap,
  presetQuestions,
  onSavePresetQuestions,
  precisPassages = [],
  onSavePrecisPassages
}: AdminPanelProps) {
  
  const [activeTab, setActiveTab] = useState<'users' | 'attempts' | 'announcements' | 'roadmap' | 'stats' | 'questions' | 'unlock-codes' | 'precis-passages' | 'activity' | 'notice' | 'login-activity' | 'test-series' | 'ranks' | 'ai-evaluation'>(() => {
    try {
      const saved = localStorage.getItem('rbi_gradeb_admin_tab');
      if (saved && saved !== 'activity' && ['users', 'attempts', 'announcements', 'roadmap', 'stats', 'questions', 'unlock-codes', 'precis-passages', 'notice', 'login-activity', 'test-series', 'ranks', 'ai-evaluation'].includes(saved)) {
        return saved as any;
      }
    } catch {}
    return 'users';
  });

  const handleTabChange = (tab: 'users' | 'attempts' | 'announcements' | 'roadmap' | 'stats' | 'questions' | 'unlock-codes' | 'precis-passages' | 'activity' | 'notice' | 'login-activity' | 'test-series' | 'ranks' | 'ai-evaluation') => {
    setActiveTab(tab);
    try {
      localStorage.setItem('rbi_gradeb_admin_tab', tab);
    } catch {}
  };

  const [adminPdfStyles, setAdminPdfStyles] = useState<Record<string, 'clean' | 'ruled' | 'grid'>>({});

  // Layout UI State for Calm Control Room
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('rbi_admin_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isMobileProfileOpen, setIsMobileProfileOpen] = useState(false);

  // Search & Filter state for streamlined admin experience
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [attemptSearchQuery, setAttemptSearchQuery] = useState('');
  const [attemptTagFilter, setAttemptTagFilter] = useState<string>('all');
  const [questionSearchQuery, setQuestionSearchQuery] = useState('');
  const [questionTagFilter, setQuestionTagFilter] = useState<string>('all');

  // Edit Question Modal State
  const [editingPresetQuestion, setEditingPresetQuestion] = useState<PresetQuestion | null>(null);
  const [editQuestText, setEditQuestText] = useState('');
  const [editQuestMarks, setEditQuestMarks] = useState<10 | 15>(10);
  const [editQuestTag, setEditQuestTag] = useState('ESI');

  const toggleSidebar = () => {
    setIsSidebarCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem('rbi_admin_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  // Unlock Codes State
  const [unlockCodes, setUnlockCodes] = useState<UnlockCode[]>(() => getUnlockCodes());
  const [newCodeVal, setNewCodeVal] = useState('');
  const [newCodeCredits, setNewCodeCredits] = useState<number>(5);
  const [newCodeDesc, setNewCodeDesc] = useState('');
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  const handleCreateUnlockCode = (e: React.FormEvent) => {
    e.preventDefault();
    const codeStr = newCodeVal.trim().toUpperCase();
    if (!codeStr) {
      alert("Please enter a valid code string.");
      return;
    }
    const newCode: UnlockCode = {
      id: `code-${Date.now()}`,
      code: codeStr,
      bonusCredits: Number(newCodeCredits) || 5,
      description: newCodeDesc.trim() || 'Admin Shared Code',
      createdAt: new Date().toISOString()
    };
    const updated = [newCode, ...unlockCodes];
    setUnlockCodes(updated);
    saveUnlockCodes(updated);
    setNewCodeVal('');
    setNewCodeDesc('');
    alert(`Unlock Code "${codeStr}" (+${newCode.bonusCredits} Credits) created successfully!`);
  };

  // Activity Guard Admin State
  const [appeals, setAppeals] = useState<UnblockAppeal[]>([]);
  const [integrityFlags, setIntegrityFlags] = useState<IntegrityFlag[]>([]);
  const [activityUsers, setActivityUsers] = useState<{ user: User; activity: UserActivity }[]>([]);
  const [appealQuestionsList, setAppealQuestionsList] = useState<AppealQuestion[]>([]);
  const [editingQuestions, setEditingQuestions] = useState<AppealQuestion[]>([]);
  const [loadingActivityData, setLoadingActivityData] = useState(false);
  const [activitySubTab, setActivitySubTab] = useState<'appeals' | 'blocked' | 'flags' | 'settings'>('appeals');
  const [appealFilter, setAppealFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Manual actions state
  const [selectedActionUserId, setSelectedActionUserId] = useState('');
  const [pauseDurationDays, setPauseDurationDays] = useState(7);
  const [manualBlockReason, setManualBlockReason] = useState('');

  const loadActivityAdminData = async () => {
    setLoadingActivityData(true);
    try {
      const headers = { 
        'x-admin-username': currentUser.username,
        'x-admin-userid': currentUser.id
      };
      const [appealsRes, flagsRes, usersRes, questionsRes] = await Promise.all([
        fetch('/api/admin/appeals', { headers }).catch(() => null),
        fetch('/api/admin/integrity-flags', { headers }).catch(() => null),
        fetch('/api/admin/activity-users', { headers }).catch(() => null),
        fetch('/api/admin/appeal-questions', { headers }).catch(() => null)
      ]);

      if (appealsRes && appealsRes.ok) {
        const data = await appealsRes.json().catch(() => null);
        if (Array.isArray(data)) setAppeals(data);
      }
      if (flagsRes && flagsRes.ok) {
        const data = await flagsRes.json().catch(() => null);
        if (Array.isArray(data)) setIntegrityFlags(data);
      }
      if (usersRes && usersRes.ok) {
        const data = await usersRes.json().catch(() => null);
        if (Array.isArray(data)) {
          const formatted = data.map((item: any) => {
            if (item.user && item.activity) return item;
            const { activity, ...userProps } = item;
            return {
              user: (item.user || userProps) as User,
              activity: (activity || {}) as UserActivity
            };
          });
          setActivityUsers(formatted);
        }
      }
      if (questionsRes && questionsRes.ok) {
        const q = await questionsRes.json().catch(() => null);
        if (Array.isArray(q)) {
          setAppealQuestionsList(q);
          setEditingQuestions(q);
        }
      }
    } catch (e) {
      console.error("Error loading activity admin data:", e);
    } finally {
      setLoadingActivityData(false);
    }
  };

  useEffect(() => {
    loadActivityAdminData();
  }, [activeTab]);

  const pendingAppealsCount = appeals.filter(a => a.status === 'pending').length;

  const handleDecideAppeal = async (appealId: string, decision: 'approved' | 'rejected') => {
    const note = decisionNotes[appealId] || '';
    if (decision === 'rejected' && !note.trim()) {
      alert("Please enter a rejection reason note explaining the decision to the candidate.");
      return;
    }
    setProcessingId(appealId);
    try {
      const res = await fetch('/api/admin/appeals/decide', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-username': currentUser.username,
          'x-admin-userid': currentUser.id
        },
        body: JSON.stringify({ appealId, decision, note: note.trim() })
      });
      if (res.ok) {
        alert(decision === 'approved' ? "Appeal approved & candidate unblocked!" : "Appeal declined.");
        loadActivityAdminData();
      } else {
        const err = await res.json().catch(() => ({}));
        alert("Error: " + (err.error || 'Failed to decide appeal'));
      }
    } catch (e: any) {
      alert("Error: " + e.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleDecideFlag = async (flagId: string, action: 'mark_genuine' | 'dismiss') => {
    setProcessingId(flagId);
    try {
      const res = await fetch('/api/admin/integrity-flags/decide', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-username': currentUser.username,
          'x-admin-userid': currentUser.id
        },
        body: JSON.stringify({ flagId, action })
      });
      if (res.ok) {
        alert(action === 'mark_genuine' ? "Attempt verified as genuine and counted." : "Flag dismissed (remains not counted).");
        loadActivityAdminData();
      } else {
        const err = await res.json().catch(() => ({}));
        alert("Error: " + (err.error || 'Failed to process flag'));
      }
    } catch (e: any) {
      alert("Error: " + e.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleResetWarnings = async (userId: string) => {
    if (!confirm("Reset all integrity warnings for this candidate?")) return;
    try {
      const res = await fetch('/api/admin/activity/reset-warnings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-username': currentUser.username,
          'x-admin-userid': currentUser.id
        },
        body: JSON.stringify({ userId })
      });
      if (res.ok) {
        alert("Integrity warnings count reset to 0.");
        loadActivityAdminData();
      }
    } catch (e: any) {
      alert("Error: " + e.message);
    }
  };

  const handleManualBlock = async (userId: string, action: 'block' | 'unblock') => {
    if (action === 'block' && !manualBlockReason.trim()) {
      alert("Please provide a reason for manually blocking writing.");
      return;
    }
    try {
      const res = await fetch('/api/admin/activity/manual-block', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-username': currentUser.username,
          'x-admin-userid': currentUser.id
        },
        body: JSON.stringify({ userId, action, reason: manualBlockReason.trim() })
      });
      if (res.ok) {
        alert(action === 'block' ? "Candidate writing blocked." : "Candidate writing unblocked.");
        setManualBlockReason('');
        loadActivityAdminData();
      }
    } catch (e: any) {
      alert("Error: " + e.message);
    }
  };

  const handlePauseGuard = async (userId: string) => {
    try {
      const res = await fetch('/api/admin/activity/pause', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-username': currentUser.username,
          'x-admin-userid': currentUser.id
        },
        body: JSON.stringify({ userId, pauseDays: pauseDurationDays })
      });
      if (res.ok) {
        alert(`Daily Activity Guard paused for candidate for ${pauseDurationDays} days.`);
        loadActivityAdminData();
      }
    } catch (e: any) {
      alert("Error: " + e.message);
    }
  };

  const handleSaveQuestions = async () => {
    if (editingQuestions.length < 3 || editingQuestions.length > 5) {
      alert("Please configure between 3 and 5 appeal questions.");
      return;
    }
    for (const q of editingQuestions) {
      if (!q.question.trim()) {
        alert("Appeal question prompts cannot be blank.");
        return;
      }
    }
    try {
      const res = await fetch('/api/admin/appeal-questions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-username': currentUser.username,
          'x-admin-userid': currentUser.id
        },
        body: JSON.stringify({ questions: editingQuestions })
      });
      if (res.ok) {
        alert("Appeal questions updated successfully.");
        loadActivityAdminData();
      }
    } catch (e: any) {
      alert("Error: " + e.message);
    }
  };

  // User Filter State
  const [userFilterTab, setUserFilterTab] = useState<'all' | 'pending' | 'active' | 'admin' | 'disabled'>('all');
  const [processingUserId, setProcessingUserId] = useState<string | null>(null);
  const [userActionNotice, setUserActionNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showUserNotice = (type: 'success' | 'error', message: string) => {
    setUserActionNotice({ type, message });
    setTimeout(() => {
      setUserActionNotice(prev => (prev?.message === message ? null : prev));
    }, 4500);
  };

  // Handle Candidate Approval
  const handleApproveCandidate = async (userId: string) => {
    if (processingUserId === userId) return;
    setProcessingUserId(userId);
    try {
      const target = users.find(u => u.id === userId);
      const updated = await approveCandidateUser(userId, currentUser.username);
      onSaveUsers(updated);
      showUserNotice('success', `Approved ${target?.name || target?.username || 'candidate'} (@${target?.username || userId}) — account is now active.`);
    } catch (e: any) {
      showUserNotice('error', `Error approving candidate: ${e.message || 'Unknown error'}`);
    } finally {
      setProcessingUserId(null);
    }
  };

  // Handle Candidate Rejection
  const handleRejectCandidate = async (userId: string) => {
    if (processingUserId === userId) return;
    setProcessingUserId(userId);
    try {
      const target = users.find(u => u.id === userId);
      const updated = await rejectCandidateUser(userId);
      onSaveUsers(updated);
      showUserNotice('success', `Declined registration request for ${target?.name || target?.username || 'candidate'}.`);
    } catch (e: any) {
      showUserNotice('error', `Error rejecting candidate: ${e.message || 'Unknown error'}`);
    } finally {
      setProcessingUserId(null);
    }
  };

  const handleDeleteUnlockCode = async (id: string) => {
    const updated = unlockCodes.filter(c => c.id !== id);
    setUnlockCodes(updated);
    saveUnlockCodes(updated);
    await deleteUnlockCodeInFirestore(id);
  };

  const handleCopyCode = (id: string, codeStr: string) => {
    navigator.clipboard.writeText(codeStr);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  const handleGrantCreditsToUser = (userId: string, credits: number) => {
    const nowIso = new Date().toISOString();
    const target = users.find(u => u.id === userId);
    const updatedUsers = users.map(u => {
      if (u.id === userId) {
        const current = u.extraEvaluationCredits || 0;
        return { ...u, extraEvaluationCredits: current + credits, updatedAt: nowIso };
      }
      return u;
    });
    onSaveUsers(updatedUsers);
    showUserNotice('success', `Granted +${credits} bonus AI evaluation credits to ${target?.name || target?.username || 'candidate'}!`);
  };

  // Preset Questions Form State
  const [newQuestText, setNewQuestText] = useState('');
  const [newQuestMarks, setNewQuestMarks] = useState<10 | 15>(15);
  const [newQuestTag, setNewQuestTag] = useState('ESI');
  const [showBulkImportModal, setShowBulkImportModal] = useState(false);

  // User Mgmt Forms
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<Role>(Role.STUDENT);

  // Password reset state
  const [selectedResetUser, setSelectedResetUser] = useState<string>('');
  const [resetPasswordVal, setResetPasswordVal] = useState('');

  // Announcement Form State
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annIsImportant, setAnnIsImportant] = useState(false);

  // Roadmap Form State
  const [roadTitle, setRoadTitle] = useState('');
  const [roadDesc, setRoadDesc] = useState('');
  const [roadQuarter, setRoadQuarter] = useState('Q3 2026');
  const [roadCategory, setRoadCategory] = useState('Syllabus');
  const [roadStatus, setRoadStatus] = useState<'upcoming' | 'planned' | 'in-progress' | 'completed'>('planned');

  // Add a user
  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || !newPassword.trim() || !newName.trim()) {
      showUserNotice('error', 'All user details must be supplied.');
      return;
    }

    const exists = users.some(u => u.username.toLowerCase() === newUsername.trim().toLowerCase());
    if (exists) {
      showUserNotice('error', 'Username already registered on this system.');
      return;
    }

    const nowIso = new Date().toISOString();
    const newUser: User = {
      id: `user-${Date.now()}`,
      username: newUsername.trim().toLowerCase(),
      passwordHash: newPassword.trim(),
      name: newName.trim(),
      role: newRole,
      isActive: true,
      status: 'active',
      totalAttempts: 0,
      createdAt: nowIso,
      approvedAt: nowIso,
      approvedBy: currentUser.username
    };

    onSaveUsers([...users, newUser]);
    
    // reset form
    setNewUsername('');
    setNewPassword('');
    setNewName('');
    showUserNotice('success', `Account @${newUser.username} provisioned and activated!`);
  };

  // Toggle user active status
  const handleToggleUserActive = (id: string) => {
    if (id === currentUser.id) {
      showUserNotice('error', 'Cannot disable your own active administrator session.');
      return;
    }
    const nowIso = new Date().toISOString();
    let targetName = '';
    let becameActive = false;
    const updated = users.map(u => {
      if (u.id === id) {
        const nextActive = !u.isActive;
        targetName = u.name || u.username;
        becameActive = nextActive;
        return { 
          ...u, 
          isActive: nextActive,
          status: nextActive ? ('active' as const) : ('banned' as const),
          approvedAt: nextActive ? (u.approvedAt || nowIso) : u.approvedAt,
          approvedBy: nextActive ? (u.approvedBy || currentUser.username) : u.approvedBy,
          updatedAt: nowIso
        };
      }
      return u;
    });
    onSaveUsers(updated);
    showUserNotice('success', `${targetName} status updated to ${becameActive ? 'Active' : 'Disabled'}.`);
  };

  // Reset user password
  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResetUser || !resetPasswordVal.trim()) {
      showUserNotice('error', 'Please select a student and provide a new password.');
      return;
    }

    const nowIso = new Date().toISOString();
    const target = users.find(u => u.id === selectedResetUser);
    const updated = users.map(u => {
      if (u.id === selectedResetUser) {
        return { ...u, passwordHash: resetPasswordVal.trim(), updatedAt: nowIso };
      }
      return u;
    });

    onSaveUsers(updated);
    setSelectedResetUser('');
    setResetPasswordVal('');
    showUserNotice('success', `Password updated for ${target?.name || target?.username || 'candidate'}.`);
  };

  // Delete user
  const handleDeleteUser = async (id: string) => {
    if (id === currentUser.id) {
      showUserNotice('error', 'Cannot delete the active administrator account.');
      return;
    }
    if (processingUserId === id) return;
    setProcessingUserId(id);
    try {
      const target = users.find(u => u.id === id);
      const remaining = await deleteUserInFirestore(id);
      onSaveUsers(remaining);
      showUserNotice('success', `Deleted account ${target?.name || target?.username || id} from database.`);
    } catch (e: any) {
      showUserNotice('error', `Error deleting user: ${e.message || 'Unknown error'}`);
    } finally {
      setProcessingUserId(null);
    }
  };

  // Add announcement
  const handleAddAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim()) {
      alert("Title and content are required.");
      return;
    }

    const newAnn: Announcement = {
      id: `ann-${Date.now()}`,
      title: annTitle.trim(),
      content: annContent.trim(),
      date: new Date().toISOString().split('T')[0],
      isImportant: annIsImportant
    };

    onSaveAnnouncements([newAnn, ...announcements]);
    setAnnTitle('');
    setAnnContent('');
    setAnnIsImportant(false);
    alert("New notice broadcasted to student portals successfully!");
  };

  // Delete announcement
  const handleDeleteAnnouncement = async (id: string) => {
    if (confirm("Delete this notice?")) {
      await deleteAnnouncementInFirestore(id);
      onSaveAnnouncements(announcements.filter(a => a.id !== id));
    }
  };

  // Add preset question
  const handleCreatePresetQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestText.trim()) {
      alert("Please enter the descriptive question text.");
      return;
    }
    const newQuest: PresetQuestion = {
      id: `pq-${Date.now()}`,
      question: newQuestText.trim(),
      marks: newQuestMarks,
      tag: newQuestTag.trim()
    };
    onSavePresetQuestions([...(presetQuestions || []), newQuest]);
    setNewQuestText('');
    alert("New descriptive preset question added successfully!");
  };

  // Bulk Import Questions Handler
  const handleBulkImportQuestions = (newQuestions: PresetQuestion[]) => {
    const updated = [...(presetQuestions || []), ...newQuestions];
    onSavePresetQuestions(updated);
    showUserNotice('success', `Successfully imported ${newQuestions.length} questions into Question Bank!`);
  };

  // Edit preset question
  const handleOpenEditPresetQuestion = (pq: PresetQuestion) => {
    setEditingPresetQuestion(pq);
    setEditQuestText(pq.question);
    setEditQuestMarks(pq.marks as 10 | 15);
    setEditQuestTag(pq.tag || 'ESI');
  };

  const handleSaveEditedPresetQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPresetQuestion) return;
    if (!editQuestText.trim()) {
      alert("Please enter the descriptive question text.");
      return;
    }
    const updated: PresetQuestion = {
      id: editingPresetQuestion.id,
      question: editQuestText.trim(),
      marks: editQuestMarks,
      tag: editQuestTag.trim()
    };
    const newList = (presetQuestions || []).map(q => q.id === editingPresetQuestion.id ? updated : q);
    onSavePresetQuestions(newList);
    setEditingPresetQuestion(null);
    alert("Question updated successfully! Changes saved to database and broadcasted across all devices.");
  };

  // Delete preset question
  const handleDeletePresetQuestion = async (id: string) => {
    if (confirm("Are you sure you want to delete this preset question? Candidates will no longer see it in their dropdown list.")) {
      await deleteQuestionInFirestore(id);
      const updated = (presetQuestions || []).filter(q => q.id !== id);
      onSavePresetQuestions(updated);
    }
  };

  // Add roadmap item
  const handleAddRoadmap = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roadTitle.trim() || !roadDesc.trim()) {
      alert("Roadmap title and description are required.");
      return;
    }

    const newItem: RoadmapItem = {
      id: `road-${Date.now()}`,
      title: roadTitle.trim(),
      description: roadDesc.trim(),
      status: roadStatus,
      quarter: roadQuarter,
      category: roadCategory
    };

    onSaveRoadmap([newItem, ...roadmap]);
    setRoadTitle('');
    setRoadDesc('');
    alert("Development roadmap status log updated.");
  };

  // Update roadmap item status
  const handleUpdateRoadmapStatus = (id: string, status: any) => {
    const updated = roadmap.map(r => {
      if (r.id === id) {
        return { ...r, status };
      }
      return r;
    });
    onSaveRoadmap(updated);
  };

  // Delete roadmap item
  const handleDeleteRoadmap = async (id: string) => {
    await deleteRoadmapInFirestore(id);
    onSaveRoadmap(roadmap.filter(r => r.id !== id));
  };

  // Admin dashboard simulated telemetry metrics
  const totalWrittenCount = attempts.length;
  const storageUsageBytes = Math.round(JSON.stringify(attempts).length * 1.5);
  const storageUsageKb = (storageUsageBytes / 1024).toFixed(2);
  const activeUsersCount = users.filter(u => u.isActive).length;

  // Calculate most practiced question
  const getMostPracticedQuestion = () => {
    if (attempts.length === 0) return 'None';
    const counts = attempts.reduce((acc, a) => {
      acc[a.question] = (acc[a.question] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    const sorted = Object.entries(counts).sort((a,b) => b[1] - a[1]);
    return sorted[0] ? `"${sorted[0][0].substring(0, 60)}..." (${sorted[0][1]} times)` : 'None';
  };

  // Calculate most active student
  const getMostActiveStudent = () => {
    if (attempts.length === 0) return 'None';
    const counts = attempts.reduce((acc, a) => {
      acc[a.studentName] = (acc[a.studentName] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    const sorted = Object.entries(counts).sort((a,b) => b[1] - a[1]);
    return sorted[0] ? `${sorted[0][0]} (${sorted[0][1]} scripts)` : 'None';
  };

  const NAV_GROUPS: {
    name: 'People' | 'Content' | 'Insights' | 'Access';
    tabs: {
      id: 'users' | 'attempts' | 'announcements' | 'roadmap' | 'stats' | 'questions' | 'unlock-codes' | 'precis-passages' | 'activity' | 'notice' | 'login-activity' | 'test-series' | 'ranks' | 'ai-evaluation';
      label: string;
      group: 'People' | 'Content' | 'Insights' | 'Access';
      icon: React.ComponentType<{ className?: string }>;
      description: string;
    }[];
  }[] = [
    {
      name: 'People',
      tabs: [
        { id: 'users', label: 'Student Registry', group: 'People', icon: Users, description: 'Manage candidate registrations, authorization requests, passwords, and account statuses' },
        { id: 'login-activity', label: 'Login Activity', group: 'People', icon: Clock, description: 'Audit candidate last login timestamps, session frequency, and device types in IST' }
      ]
    },
    {
      name: 'Content',
      tabs: [
        { id: 'ranks', label: 'Levels & Ranks', group: 'Content', icon: Award, description: 'Configure answer-writing levels, rank titles, emoji badges, and answer count milestones (e.g., 1 answer, 5 answers)' },
        { id: 'test-series', label: 'Test Series', group: 'Content', icon: Layers, description: 'Manage course curriculum, chapters, scheduled tests, and MCQ/descriptive question banks' },
        { id: 'questions', label: 'RBI Preset Questions', group: 'Content', icon: FileText, description: 'Configure RBI Grade B descriptive question pool, marks, and sectional tags' },
        { id: 'precis-passages', label: 'Précis Passages', group: 'Content', icon: BookOpen, description: 'Manage editorial passages, word limits, and reference precis guides' },
        { id: 'announcements', label: 'Announcement Board', group: 'Content', icon: Megaphone, description: 'Broadcast urgent alerts and updates directly to candidate dashboards' },
        { id: 'roadmap', label: 'Roadmap Manager', group: 'Content', icon: Map, description: 'Maintain platform development milestones, quarters, and release tracks' },
        { id: 'notice', label: 'Notice Pop-up', group: 'Content', icon: BellRing, description: 'Configure the mandatory login notice pop-up dialog, frequency, and severity' }
      ]
    },
    {
      name: 'Insights',
      tabs: [
        { id: 'attempts', label: 'Audited Scripts', group: 'Insights', icon: History, description: 'Review submitted candidate descriptive scripts, word counts, and export PDF/DOCX' },
        { id: 'stats', label: 'Server Telemetry', group: 'Insights', icon: BarChart3, description: 'Inspect system operational metrics, server storage load, and practice volume' }
      ]
    },
    {
      name: 'Access',
      tabs: [
        { id: 'ai-evaluation', label: 'AI Evaluation Control', group: 'Access', icon: Sparkles, description: 'Manage candidate access, quota grants, evaluation prompts, reference frameworks, and scoring models' },
        { id: 'unlock-codes', label: 'Unlock Codes & AI Quotas', group: 'Access', icon: Key, description: 'Generate promo passes and grant bonus AI evaluation credits to candidate accounts' }
      ]
    }
  ];

  const getTabFullLabel = (tabId: string): string => {
    switch (tabId) {
      case 'ai-evaluation': return 'AI Evaluation Control';
      case 'ranks': return 'Levels & Ranks';
      case 'test-series': return 'Test Series';
      case 'users': return `Student Registry (${users.length})`;
      case 'attempts': return `Audited Scripts (${attempts.length})`;
      case 'questions': return `RBI Preset Questions (${presetQuestions ? presetQuestions.length : 0})`;
      case 'precis-passages': return `Précis Passages (${precisPassages.length})`;
      case 'unlock-codes': return `Unlock Codes & AI Quotas (${unlockCodes.length})`;
      case 'activity': return 'Activity & Appeals';
      case 'announcements': return 'Announcement Board';
      case 'roadmap': return 'Roadmap Manager';
      case 'stats': return 'Server Telemetry';
      case 'notice': return 'Notice Pop-up';
      case 'login-activity': return 'Login Activity';
      default: return '';
    }
  };

  const getTabAttention = (tabId: string): boolean => {
    if (tabId === 'activity') return pendingAppealsCount > 0;
    if (tabId === 'users') {
      const pendingUsersCount = users.filter(u => u.status === 'pending' || (!u.isActive && u.status !== 'banned' && u.status !== 'rejected')).length;
      return pendingUsersCount > 0;
    }
    return false;
  };

  const allTabs = NAV_GROUPS.flatMap(g => g.tabs);
  const currentTabDef = allTabs.find(t => t.id === activeTab) || allTabs[0];
  const CurrentTabIcon = currentTabDef?.icon || Users;
  const currentFullLabel = getTabFullLabel(activeTab);

  return (
    <div id="admin-panel-container" className="min-h-screen flex flex-col font-sans bg-[#F8FAFC] text-[#0F172A]">
      {/* 1. Slim Executive Header (56-64px) */}
      <header className="h-14 sm:h-16 sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-4 sm:px-6 flex items-center justify-between gap-3 shadow-xs">
        {/* Left Branding */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMobileNavOpen(true)}
            className="min-[900px]:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            aria-label="Open Navigation"
          >
            <Menu className="w-5 h-5" />
          </button>

          <BrandLogo variant="dark" size="md" />

          <span className="hidden min-[1100px]:inline text-xs font-medium text-slate-400 border-l border-slate-200 pl-3">
            Banking &amp; Regulatory Exam Simulator
          </span>

          <span className="bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-[11px] font-semibold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse"></span>
            Admin Cockpit
          </span>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-medium text-slate-600">
            <div className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold text-[10px] flex items-center justify-center shadow-2xs">
              {(currentUser.name || currentUser.username || 'A')[0].toUpperCase()}
            </div>
            <span>Admin:</span>
            <span className="font-semibold text-slate-900">{currentUser.name || currentUser.username}</span>
          </div>

          <button
            onClick={onLogout}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-semibold border border-slate-200 transition-colors shadow-2xs cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 text-slate-500" />
            <span>Exit Cockpit</span>
          </button>

          {/* Mobile Profile Trigger */}
          <div className="relative sm:hidden">
            <button
              onClick={() => setIsMobileProfileOpen(prev => !prev)}
              className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center border border-indigo-200 cursor-pointer"
              aria-label="Admin Profile"
            >
              {(currentUser.name || currentUser.username || 'A')[0].toUpperCase()}
            </button>

            {isMobileProfileOpen && (
              <>
                <div 
                  className="fixed inset-0 z-40 bg-black/10" 
                  onClick={() => setIsMobileProfileOpen(false)} 
                />
                <div className="absolute right-0 top-10 w-64 bg-white rounded-xl shadow-lg border border-slate-200 p-3 z-50 text-xs space-y-2">
                  <div className="px-2 py-1 text-slate-500 border-b border-slate-100">
                    <div className="text-[10px] uppercase font-bold text-slate-400">Authenticated Admin</div>
                    <div className="font-semibold text-slate-900 truncate mt-0.5">{currentUser.name || currentUser.username}</div>
                    <div className="text-[11px] text-slate-400">Role: Administrator</div>
                  </div>
                  <button
                    onClick={() => {
                      setIsMobileProfileOpen(false);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-rose-700 hover:bg-rose-50 font-semibold transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 text-rose-600" />
                    <span>Exit Cockpit</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 2. Mobile Sticky Sub-Header (under 900px) */}
      <div className="min-[900px]:hidden sticky top-14 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 py-2.5 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 border border-indigo-100">
            {CurrentTabIcon && <CurrentTabIcon className="w-4 h-4" />}
          </div>
          <div className="truncate">
            <div className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5">
              <span>{currentFullLabel}</span>
            </div>
            <div className="text-[10px] text-slate-400 font-medium">{currentTabDef?.group}</div>
          </div>
        </div>

        <button
          onClick={() => setIsMobileNavOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-3.5 h-3.5 text-slate-600" />
          <span>Menu</span>
          {pendingAppealsCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
          )}
        </button>
      </div>

      {/* 3. Main Workspace Layout */}
      <div className="flex-1 flex w-full">
        {/* Desktop Left Sidebar (>= 900px) */}
        <aside className={`hidden min-[900px]:flex flex-col border-r border-slate-200/90 bg-white sticky top-14 sm:top-16 h-[calc(100vh-3.5rem)] sm:h-[calc(100vh-4rem)] transition-all duration-150 z-20 shrink-0 ${isSidebarCollapsed ? 'w-16' : 'w-64'}`}>
          <div className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5 adm-sidebar-scroll">
            {NAV_GROUPS.map(group => (
              <div key={group.name} className="space-y-1">
                {!isSidebarCollapsed ? (
                  <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    {group.name}
                  </div>
                ) : (
                  <div className="border-t border-slate-100 my-2"></div>
                )}

                {group.tabs.map(tab => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  const fullLabel = getTabFullLabel(tab.id);
                  const hasAttention = getTabAttention(tab.id);

                  return (
                    <button
                      key={tab.id}
                      onClick={() => handleTabChange(tab.id)}
                      title={isSidebarCollapsed ? fullLabel : undefined}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer relative group ${
                        isActive
                          ? 'bg-indigo-50/90 text-indigo-700 font-semibold border-l-2 border-indigo-600 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 border-l-2 border-transparent'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 transition-colors ${isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-700'}`} />
                      
                      {!isSidebarCollapsed && (
                        <span className="truncate flex-1 text-left">{fullLabel}</span>
                      )}

                      {hasAttention && (
                        <span className={`w-2 h-2 rounded-full bg-amber-500 shrink-0 ${isSidebarCollapsed ? 'absolute top-2 right-2' : ''}`} />
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Sidebar Footer Collapse Toggle */}
          <div className="p-2 border-t border-slate-100">
            <button
              onClick={toggleSidebar}
              className="w-full flex items-center justify-center gap-2 p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 text-xs font-medium transition-colors cursor-pointer"
              title={isSidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              {isSidebarCollapsed ? (
                <PanelLeft className="w-4 h-4" />
              ) : (
                <>
                  <PanelLeftClose className="w-4 h-4" />
                  <span className="text-[11px]">Collapse sidebar</span>
                </>
              )}
            </button>
          </div>
        </aside>

        {/* Content Body Container */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Main Content Area */}
          <main className="flex-1 min-w-0 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
            {/* Active Tab Page Title Row */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 shadow-2xs">
                  {CurrentTabIcon && <CurrentTabIcon className="w-5 h-5" />}
                </div>
                <div>
                  <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                    {currentFullLabel}
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {currentTabDef?.description}
                  </p>
                </div>
              </div>
            </div>
        
        {/* TAB 1: USER REGISTRY MANAGEMENT */}
        {activeTab === 'users' && (() => {
          const pendingUsers = users.filter(u => u.status === 'pending' || (!u.isActive && u.status !== 'banned' && u.status !== 'rejected'));
          const activeUsers = users.filter(u => u.isActive);
          const adminUsers = users.filter(u => u.role === Role.ADMIN);
          const disabledUsers = users.filter(u => !u.isActive && u.status !== 'pending');

          let filtered = users;
          if (userFilterTab === 'pending') {
            filtered = pendingUsers;
          } else if (userFilterTab === 'active') {
            filtered = activeUsers;
          } else if (userFilterTab === 'admin') {
            filtered = adminUsers;
          } else if (userFilterTab === 'disabled') {
            filtered = disabledUsers;
          }

          if (userSearchQuery.trim()) {
            const q = userSearchQuery.trim().toLowerCase();
            filtered = filtered.filter(u =>
              (u.name && u.name.toLowerCase().includes(q)) ||
              (u.username && u.username.toLowerCase().includes(q))
            );
          }

          return (
            <div className="grid lg:grid-cols-3 gap-6">
              
              {/* User List Panel */}
              <div className="lg:col-span-2 space-y-5">

                {/* Inline Action Feedback Banner */}
                {userActionNotice && (
                  <div className={`rounded-2xl px-4 py-3 border text-xs font-semibold flex items-center justify-between gap-3 shadow-xs transition-all ${
                    userActionNotice.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}>
                    <div className="flex items-center gap-2">
                      {userActionNotice.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                      <span>{userActionNotice.message}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUserActionNotice(null)}
                      className="text-[11px] opacity-70 hover:opacity-100 cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {/* Pending Approvals High Priority Banner */}
                {pendingUsers.length > 0 && (
                  <div className="bg-amber-50/80 border border-amber-200/90 rounded-2xl p-4.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                        <Clock className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs uppercase text-amber-950 tracking-wider flex items-center gap-1.5">
                          Pending Authorization Requests ({pendingUsers.length})
                        </h4>
                        <p className="text-xs text-amber-800/90 mt-0.5 leading-relaxed">
                          New candidates registered for examination access. Approve to grant instant CBT terminal credentials.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setUserFilterTab('pending')}
                      className="text-xs font-semibold text-amber-900 bg-amber-200/80 hover:bg-amber-200 px-3 py-1.5 rounded-lg border border-amber-300 transition-colors cursor-pointer shrink-0 self-start sm:self-center"
                    >
                      Review Pending ({pendingUsers.length})
                    </button>
                  </div>
                )}

                <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
                  
                  {/* Search & Filter Header */}
                  <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3.5 bg-slate-50/40">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Candidate Directory
                        </h3>
                        <p className="text-xs text-slate-500">
                          {users.length} total registrants • {activeUsers.length} active in CBT terminal
                        </p>
                      </div>

                      {/* Filter Segmented Controls */}
                      <div className="inline-flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/60 overflow-x-auto">
                        <button
                          onClick={() => setUserFilterTab('all')}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            userFilterTab === 'all'
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          All ({users.length})
                        </button>
                        <button
                          onClick={() => setUserFilterTab('pending')}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                            userFilterTab === 'pending'
                              ? 'bg-amber-500 text-slate-950 shadow-xs font-bold'
                              : pendingUsers.length > 0 ? 'text-amber-700 font-bold bg-amber-100/70' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Pending ({pendingUsers.length})
                        </button>
                        <button
                          onClick={() => setUserFilterTab('active')}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            userFilterTab === 'active'
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Active ({activeUsers.length})
                        </button>
                        <button
                          onClick={() => setUserFilterTab('admin')}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            userFilterTab === 'admin'
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Admins ({adminUsers.length})
                        </button>
                      </div>
                    </div>

                    {/* Quick Search Bar */}
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={userSearchQuery}
                        onChange={(e) => setUserSearchQuery(e.target.value)}
                        placeholder="Search candidate by name or username (enrollment ID)..."
                        className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                      />
                      {userSearchQuery && (
                        <button
                          onClick={() => setUserSearchQuery('')}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  {/* User List */}
                  <div className="divide-y divide-slate-100">
                    {filtered.length === 0 ? (
                      <div className="p-12 text-center text-slate-400 text-xs">
                        <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="font-semibold text-slate-600">No candidates match current query</p>
                        <p className="text-slate-400 mt-0.5">Try adjusting your search terms or filter selection</p>
                      </div>
                    ) : (
                      filtered.map(u => {
                        const isPending = u.status === 'pending' || (!u.isActive && u.status !== 'banned' && u.status !== 'rejected');

                        return (
                          <div 
                            key={u.id} 
                            className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between transition-colors gap-4 ${
                              isPending ? 'bg-amber-50/40 hover:bg-amber-50/60 border-l-4 border-l-amber-500' : 'hover:bg-slate-50/70'
                            }`}
                          >
                            <div className="flex gap-3.5 items-center min-w-0">
                              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 shadow-2xs ${
                                isPending 
                                  ? 'bg-amber-100 text-amber-900 border border-amber-300' 
                                  : u.role === Role.ADMIN 
                                    ? 'bg-purple-100 text-purple-900 border border-purple-200' 
                                    : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                              }`}>
                                {u.name ? u.name[0].toUpperCase() : 'U'}
                              </div>
                              <div className="space-y-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-slate-900 text-sm">{u.name}</span>
                                  
                                  {/* Role Pill */}
                                  <span className={`text-[10px] font-mono font-semibold uppercase px-2 py-0.5 border rounded-md ${
                                    u.role === Role.ADMIN 
                                      ? 'bg-purple-50 text-purple-700 border-purple-200' 
                                      : 'bg-slate-100 text-slate-700 border-slate-200'
                                  }`}>
                                    {u.role}
                                  </span>
                                  {u.isGuest && (
                                    <span className="text-[10px] font-mono font-semibold uppercase px-2 py-0.5 border rounded-md bg-indigo-50 text-indigo-700 border-indigo-200">
                                      Guest
                                    </span>
                                  )}

                                  {/* Status Pill */}
                                  {isPending ? (
                                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 border rounded-md bg-amber-500 text-slate-950 border-amber-600 shadow-2xs flex items-center gap-1">
                                      <Clock className="w-3 h-3" /> Pending Authorization
                                    </span>
                                  ) : u.isActive ? (
                                    <span className="text-[10px] font-mono font-semibold uppercase px-2 py-0.5 border rounded-md bg-emerald-50 text-emerald-700 border-emerald-200">
                                      Active
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-mono font-semibold uppercase px-2 py-0.5 border rounded-md bg-rose-50 text-rose-700 border-rose-200">
                                      Disabled
                                    </span>
                                  )}

                                  {u.extraEvaluationCredits && u.extraEvaluationCredits > 0 ? (
                                    <span className="text-[10px] font-mono font-semibold px-2 py-0.5 border rounded-md bg-amber-50 text-amber-800 border-amber-200">
                                      +{u.extraEvaluationCredits} Bonus Quota
                                    </span>
                                  ) : null}
                                </div>

                                <div className="text-xs text-slate-500 font-mono flex items-center gap-2 flex-wrap">
                                  <span>ID: <strong className="text-slate-800">{u.username}</strong></span>
                                  <span className="text-slate-300">•</span>
                                  <span>Pwd: <strong className="text-slate-700">{u.passwordHash}</strong></span>
                                  {u.createdAt && (
                                    <>
                                      <span className="text-slate-300">•</span>
                                      <span className="text-slate-400">Reg: {new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                                    </>
                                  )}
                                  {u.approvedBy && (
                                    <>
                                      <span className="text-slate-300">•</span>
                                      <span className="text-emerald-700 font-sans font-medium">Approved by {u.approvedBy}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                              
                              {/* If Pending: Show Instant Approve / Reject */}
                              {isPending ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={processingUserId === u.id}
                                    onClick={() => handleApproveCandidate(u.id)}
                                    className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                                    title="Approve candidate enrollment and activate account"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {processingUserId === u.id ? 'Approving...' : 'Approve'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={processingUserId === u.id}
                                    onClick={() => handleRejectCandidate(u.id)}
                                    className="bg-white hover:bg-rose-50 disabled:opacity-60 text-slate-600 hover:text-rose-700 border border-slate-200 hover:border-rose-200 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase flex items-center gap-1 transition-all cursor-pointer"
                                    title="Decline candidate registration request"
                                  >
                                    <XCircle className="w-3.5 h-3.5" /> Reject
                                  </button>
                                </>
                              ) : (
                                <>
                                  {/* Status Toggle Button */}
                                  <button
                                    onClick={() => handleToggleUserActive(u.id)}
                                    disabled={u.id === currentUser.id}
                                    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold uppercase transition-all border cursor-pointer ${
                                      u.isActive 
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100/70' 
                                        : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100/70'
                                    }`}
                                  >
                                    {u.isActive ? 'Active' : 'Disabled'}
                                  </button>

                                  {/* Grant Quota Button */}
                                  {u.role === Role.STUDENT && (
                                    <button
                                      onClick={() => handleGrantCreditsToUser(u.id, 5)}
                                      className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/80 rounded-lg text-[11px] font-semibold uppercase transition-all cursor-pointer"
                                      title="Grant +5 Extra AI Evaluation Credits"
                                    >
                                      +5 Quota
                                    </button>
                                  )}
                                </>
                              )}

                              {/* Delete User Button */}
                              <button
                                onClick={() => handleDeleteUser(u.id)}
                                disabled={u.id === currentUser.id}
                                className="p-2 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-lg disabled:opacity-30 transition-colors cursor-pointer"
                                title="Permanently delete user and their logs"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* User Forms and Resets */}
              <div className="space-y-6">
                
                {/* Create User form */}
                <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
                    <UserPlus className="w-4 h-4 text-indigo-600" />
                    Provision Student Account
                  </h4>

                  <form onSubmit={handleCreateUser} className="space-y-3.5 text-xs">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="e.g. Ramesh Kumar"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">Username (Enrollment ID)</label>
                      <input
                        type="text"
                        required
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        placeholder="e.g. ramesh_rbi"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">System Password</label>
                      <input
                        type="text"
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="e.g. keyPass123"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">Role Authority</label>
                      <select
                        value={newRole}
                        onChange={(e) => setNewRole(e.target.value as any)}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
                      >
                        <option value={Role.STUDENT}>Candidate (STUDENT) - Auto Activated</option>
                        <option value={Role.ADMIN}>System Operator (ADMIN)</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl uppercase tracking-wider cursor-pointer shadow-xs transition-colors"
                    >
                      Provision &amp; Activate Account
                    </button>
                  </form>
                </div>

                {/* Reset Password Form */}
                <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
                    <Lock className="w-4 h-4 text-indigo-600" />
                    Override User Password
                  </h4>

                  <form onSubmit={handleResetPassword} className="space-y-3.5 text-xs">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">Target Account</label>
                      <select
                        value={selectedResetUser}
                        onChange={(e) => setSelectedResetUser(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
                      >
                        <option value="">-- Choose Candidate Account --</option>
                        {users.map(u => (
                          <option key={u.id} value={u.id}>({u.username}) {u.name} [{u.status || (u.isActive ? 'active' : 'pending')}]</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">New Password String</label>
                      <input
                        type="text"
                        value={resetPasswordVal}
                        onChange={(e) => setResetPasswordVal(e.target.value)}
                        placeholder="e.g. overridePass99"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl uppercase tracking-wider cursor-pointer shadow-xs transition-colors"
                    >
                      Commit Password Reset
                    </button>
                  </form>
                </div>

              </div>
            </div>
          );
        })()}

        {/* TAB 2: AUDITED DESCRIPTIVE SCRIPTS */}
        {activeTab === 'attempts' && (() => {
          const totalWords = attempts.reduce((acc, a) => acc + (a.wordCount || 0), 0);
          const avgWords = attempts.length > 0 ? Math.round(totalWords / attempts.length) : 0;
          const totalPracticeMinutes = Math.round(attempts.reduce((acc, a) => acc + (a.timeTakenSeconds || 0), 0) / 60);

          const filteredAttempts = attempts.filter(att => {
            if (attemptSearchQuery.trim()) {
              const q = attemptSearchQuery.trim().toLowerCase();
              const matchName = att.studentName && att.studentName.toLowerCase().includes(q);
              const matchQuest = att.question && att.question.toLowerCase().includes(q);
              if (!matchName && !matchQuest) return false;
            }
            if (attemptTagFilter !== 'all') {
              const qUpper = (att.question || '').toUpperCase();
              if (attemptTagFilter === 'ESI' && !qUpper.includes('ESI') && !qUpper.includes('ECONOMIC') && !qUpper.includes('SOCIAL')) return false;
              if (attemptTagFilter === 'FM' && !qUpper.includes('FM') && !qUpper.includes('FINANCE') && !qUpper.includes('MANAGEMENT')) return false;
              if (attemptTagFilter === 'English' && !qUpper.includes('ENGLISH') && !qUpper.includes('PRECIS') && !qUpper.includes('ESSAY')) return false;
              if (attemptTagFilter === 'Essay' && !qUpper.includes('ESSAY')) return false;
              if (attemptTagFilter === 'Précis' && !qUpper.includes('PRECIS') && !qUpper.includes('PRÉCIS')) return false;
            }
            return true;
          });

          return (
            <div className="space-y-6">
              {/* Metric Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200/90 rounded-2xl p-4.5 shadow-xs flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                    <History className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Total Audited Scripts</span>
                    <span className="text-xl font-bold text-slate-900 block mt-0.5">{attempts.length}</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/90 rounded-2xl p-4.5 shadow-xs flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Average Word Count</span>
                    <span className="text-xl font-bold text-slate-900 block mt-0.5">{avgWords} words</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/90 rounded-2xl p-4.5 shadow-xs flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Cumulative Practice</span>
                    <span className="text-xl font-bold text-slate-900 block mt-0.5">{totalPracticeMinutes} minutes</span>
                  </div>
                </div>
              </div>

              {/* Main Log Table Card */}
              <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
                
                {/* Search & Filter Bar */}
                <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/40 space-y-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Candidate Answer Script Log
                      </h3>
                      <p className="text-xs text-slate-500">
                        Showing {filteredAttempts.length} of {attempts.length} submitted answers
                      </p>
                    </div>

                    {/* Tag Filter */}
                    <div className="inline-flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/60 overflow-x-auto">
                      {(['all', 'ESI', 'FM', 'English', 'Essay', 'Précis'] as const).map(tag => (
                        <button
                          key={tag}
                          onClick={() => setAttemptTagFilter(tag)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            attemptTagFilter === tag
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {tag === 'all' ? 'All Sections' : tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Search Input */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={attemptSearchQuery}
                      onChange={(e) => setAttemptSearchQuery(e.target.value)}
                      placeholder="Search by student name or question paper prompt..."
                      className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                    />
                    {attemptSearchQuery && (
                      <button
                        onClick={() => setAttemptSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {filteredAttempts.length === 0 ? (
                  <div className="p-16 text-center text-slate-500">
                    <History className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                    <h4 className="font-bold text-slate-800 text-sm">No Answer Scripts Found</h4>
                    <p className="text-xs text-slate-400 mt-1">
                      {attempts.length === 0 ? 'No candidates have submitted descriptive responses yet.' : 'No scripts match your search filters.'}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 uppercase font-mono text-[10px] tracking-wider">
                          <th className="py-3 px-4 font-bold">Candidate</th>
                          <th className="py-3 px-4 font-bold">Submitted Date</th>
                          <th className="py-3 px-4 font-bold">Question Prompt</th>
                          <th className="py-3 px-4 font-bold">Word Count</th>
                          <th className="py-3 px-4 font-bold">Timer</th>
                          <th className="py-3 px-4 font-bold text-right">Export Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredAttempts.map((att) => {
                          const limit = att.marks === 10 ? 400 : 600;
                          const isOver = att.wordCount > limit;
                          return (
                            <tr key={att.id} className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-3.5 px-4 font-semibold text-slate-900">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                                    {(att.studentName || 'S')[0].toUpperCase()}
                                  </div>
                                  <span className="truncate max-w-[140px]">{att.studentName}</span>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 font-mono text-slate-500">
                                {new Date(att.submittedAt).toLocaleDateString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric'
                                })}
                              </td>
                              <td className="py-3.5 px-4 max-w-xs text-slate-700" title={att.question}>
                                <div className="truncate">{att.question}</div>
                                {att.testId && (
                                  <span className="inline-block mt-1 bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] px-1.5 py-0.2 rounded-md font-bold font-mono uppercase">
                                    Test Series
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-4">
                                <span className={`font-mono font-bold ${isOver ? 'text-rose-600' : 'text-emerald-700'}`}>
                                  {att.wordCount}
                                </span>
                                <span className="text-slate-400 font-mono text-[11px]">/{limit}w</span>
                              </td>
                              <td className="py-3.5 px-4 font-mono text-slate-600">
                                {Math.floor(att.timeTakenSeconds / 60)}m {att.timeTakenSeconds % 60}s
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <div className="flex items-center justify-end gap-1.5 ml-auto w-fit">
                                  <select
                                    value={adminPdfStyles[att.id] || 'clean'}
                                    onChange={(e) => setAdminPdfStyles({...adminPdfStyles, [att.id]: e.target.value as any})}
                                    className="bg-white border border-slate-200 text-[11px] rounded-lg px-2 py-1 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-2xs"
                                  >
                                    <option value="clean">Clean</option>
                                    <option value="ruled">Ruled</option>
                                    <option value="grid">Grid</option>
                                  </select>
                                  <button
                                    onClick={() => generateAttemptPDF(att, adminPdfStyles[att.id] || 'clean')}
                                    className="bg-indigo-50 hover:bg-indigo-100/80 text-indigo-700 border border-indigo-200/80 px-2.5 py-1 rounded-lg font-bold text-[10px] uppercase flex items-center gap-1 cursor-pointer transition-colors"
                                  >
                                    <Download className="w-3 h-3" /> PDF
                                  </button>
                                  <button
                                    onClick={() => generateAttemptDOCX(att)}
                                    className="bg-emerald-50 hover:bg-emerald-100/80 text-emerald-800 border border-emerald-200/80 px-2.5 py-1 rounded-lg font-bold text-[10px] uppercase flex items-center gap-1 cursor-pointer transition-colors"
                                    title="Download Word Transcript"
                                  >
                                    <Download className="w-3 h-3" /> Word
                                  </button>
                                  <button
                                    onClick={async () => {
                                      if (confirm(`Delete answer transcript for "${att.studentName}"?`)) {
                                        await deleteAttemptInFirestore(att.id);
                                        onDeleteAttempt(att.id);
                                      }
                                    }}
                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 rounded-lg cursor-pointer transition-colors"
                                    title="Delete Attempt Transcript"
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
            </div>
          );
        })()}

        {/* TAB 3: ANNOUNCEMENT BOARD */}
        {activeTab === 'announcements' && (
          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/40 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Broadcasted Announcements</h3>
                  <p className="text-xs text-slate-500">Live notices visible to all candidate exam dashboards</p>
                </div>
                <span className="text-xs font-mono font-semibold text-slate-500 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                  {announcements.length} Total
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {announcements.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 text-xs">
                    <Megaphone className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-600">No active announcements</p>
                    <p className="text-slate-400 mt-0.5">Use the broadcast form to publish updates to students</p>
                  </div>
                ) : (
                  announcements.map(ann => (
                    <div key={ann.id} className="p-5 hover:bg-slate-50/60 transition-colors">
                      <div className="flex justify-between items-start gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-slate-900 text-sm">{ann.title}</h4>
                            {ann.isImportant && (
                              <span className="text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-md uppercase">
                                Urgent
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 font-mono block">{ann.date}</span>
                        </div>

                        <button
                          onClick={() => handleDeleteAnnouncement(ann.id)}
                          className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                          title="Delete notice"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">{ann.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs h-fit">
              <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
                <Megaphone className="w-4 h-4 text-indigo-600" />
                Broadcast New Announcement
              </h4>

              <form onSubmit={handleAddAnnouncement} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">Notice Headline</label>
                  <input
                    type="text"
                    required
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="e.g. Phase 2 Descriptive Mock Test Released"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">Announcement Content</label>
                  <textarea
                    required
                    value={annContent}
                    onChange={(e) => setAnnContent(e.target.value)}
                    placeholder="Provide full description and instructions for candidates..."
                    rows={5}
                    className="w-full border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 leading-relaxed resize-none"
                  />
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <input
                    type="checkbox"
                    id="isImportant"
                    checked={annIsImportant}
                    onChange={(e) => setAnnIsImportant(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                  />
                  <label htmlFor="isImportant" className="font-semibold text-slate-700 text-xs cursor-pointer select-none">
                    Flag as Urgent / High Priority
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl uppercase tracking-wider cursor-pointer shadow-xs transition-colors"
                >
                  Broadcast to Candidates
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 4: ROADMAP LOG MANAGER */}
        {activeTab === 'roadmap' && (
          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/40 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Platform Development Milestones</h3>
                  <p className="text-xs text-slate-500">Track release schedule, quarters, and operational features</p>
                </div>
                <span className="text-xs font-mono font-semibold text-slate-500 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                  {roadmap.length} Milestones
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {roadmap.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 text-xs">
                    <Map className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-600">No roadmap items recorded</p>
                    <p className="text-slate-400 mt-0.5">Add planned platform features using the form</p>
                  </div>
                ) : (
                  roadmap.map(item => (
                    <div key={item.id} className="p-5 flex justify-between items-start gap-4 hover:bg-slate-50/60 transition-colors">
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-slate-900 text-sm">{item.title}</h4>
                          <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md ${
                            item.status === 'completed'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : item.status === 'in-progress'
                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}>
                            {item.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                        
                        <div className="flex items-center gap-3 pt-1 text-xs text-slate-500 font-mono">
                          <span>Target: <strong className="text-slate-800">{item.quarter}</strong></span>
                          <span>•</span>
                          <span>Category: <strong className="text-slate-800">{item.category}</strong></span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <select
                          value={item.status}
                          onChange={(e) => handleUpdateRoadmapStatus(item.id, e.target.value as any)}
                          className="bg-white border border-slate-200 rounded-lg text-xs font-semibold px-2.5 py-1 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-2xs cursor-pointer"
                        >
                          <option value="planned">Planned</option>
                          <option value="in-progress">In Progress</option>
                          <option value="upcoming">Upcoming</option>
                          <option value="completed">Completed</option>
                        </select>

                        <button
                          onClick={() => handleDeleteRoadmap(item.id)}
                          className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Delete roadmap entry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs h-fit">
              <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
                <Map className="w-4 h-4 text-indigo-600" />
                Add Roadmap Milestone
              </h4>

              <form onSubmit={handleAddRoadmap} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">Feature Title</label>
                  <input
                    type="text"
                    required
                    value={roadTitle}
                    onChange={(e) => setRoadTitle(e.target.value)}
                    placeholder="e.g. AI Grammar & Argument Scoring Matrix"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">Description</label>
                  <textarea
                    required
                    value={roadDesc}
                    onChange={(e) => setRoadDesc(e.target.value)}
                    placeholder="Explain what capabilities this release introduces..."
                    rows={4}
                    className="w-full border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 leading-relaxed resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">Target Quarter</label>
                    <input
                      type="text"
                      required
                      value={roadQuarter}
                      onChange={(e) => setRoadQuarter(e.target.value)}
                      placeholder="e.g. Q3 2026"
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">Category</label>
                    <input
                      type="text"
                      required
                      value={roadCategory}
                      onChange={(e) => setRoadCategory(e.target.value)}
                      placeholder="e.g. Evaluation"
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">Initial Status</label>
                  <select
                    value={roadStatus}
                    onChange={(e) => setRoadStatus(e.target.value as any)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="planned">Planned</option>
                    <option value="upcoming">Upcoming</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl uppercase tracking-wider cursor-pointer shadow-xs transition-colors"
                >
                  Commit Roadmap Entry
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB: PRESET QUESTIONS MANAGER */}
        {activeTab === 'questions' && (() => {
          const allQuestions = presetQuestions || [];
          const filteredQuestions = allQuestions.filter(pq => {
            if (questionSearchQuery.trim()) {
              const q = questionSearchQuery.trim().toLowerCase();
              const matchQ = pq.question && pq.question.toLowerCase().includes(q);
              const matchTag = pq.tag && pq.tag.toLowerCase().includes(q);
              if (!matchQ && !matchTag) return false;
            }
            if (questionTagFilter !== 'all' && pq.tag !== questionTagFilter) {
              return false;
            }
            return true;
          });

          return (
            <div className="grid lg:grid-cols-3 gap-6">
              
              {/* Left: Preset Questions List */}
              <div className="lg:col-span-2 space-y-5">
                <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
                  
                  {/* Search & Filter Header */}
                  <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/40 space-y-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">RBI Grade B Question Bank</h3>
                          <p className="text-xs text-slate-500">
                            {filteredQuestions.length} of {allQuestions.length} questions available to students
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowBulkImportModal(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold border border-indigo-200/80 transition-all cursor-pointer shadow-2xs hover:shadow-xs"
                        >
                          <Upload className="w-3.5 h-3.5 text-indigo-600" />
                          Import Bulk Questions
                        </button>
                      </div>

                      {/* Tag Filters */}
                      <div className="inline-flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/60 overflow-x-auto">
                        {(['all', 'ESI', 'FM', 'English', 'Essay', 'General'] as const).map(tag => (
                          <button
                            key={tag}
                            onClick={() => setQuestionTagFilter(tag)}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                              questionTagFilter === tag
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {tag === 'all' ? 'All Tags' : tag}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Search Bar */}
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={questionSearchQuery}
                        onChange={(e) => setQuestionSearchQuery(e.target.value)}
                        placeholder="Search questions by topic, keywords, or syllabus tags..."
                        className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                      />
                      {questionSearchQuery && (
                        <button
                          onClick={() => setQuestionSearchQuery('')}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Questions List */}
                  <div className="divide-y divide-slate-100">
                    {filteredQuestions.length === 0 ? (
                      <div className="p-12 text-center text-slate-400 text-xs">
                        <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="font-semibold text-slate-600">No questions match filter</p>
                        <p className="text-slate-400 mt-0.5">Try searching with other terms or provision a new question</p>
                      </div>
                    ) : (
                      filteredQuestions.map((pq, idx) => (
                        <div key={pq.id || `pq-${idx}`} className="p-5 flex flex-col md:flex-row md:items-center justify-between hover:bg-slate-50/60 transition-colors gap-4">
                          <div className="space-y-2 flex-1 pr-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="bg-indigo-50 text-indigo-700 font-bold text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-md border border-indigo-100">
                                {pq.tag}
                              </span>
                              <span className="bg-slate-100 text-slate-700 font-mono text-[10px] font-bold px-2 py-0.5 rounded-md border border-slate-200">
                                {pq.marks} MARKS
                              </span>
                            </div>
                            <p className="text-slate-800 text-sm font-medium leading-relaxed">
                              {pq.question}
                            </p>
                          </div>
                          <div className="flex items-center shrink-0 gap-1.5">
                            <button
                              onClick={() => handleOpenEditPresetQuestion(pq)}
                              className="p-2 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 border border-transparent hover:border-indigo-100 rounded-lg transition-colors cursor-pointer"
                              title="Edit Question"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeletePresetQuestion(pq.id)}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 rounded-lg transition-colors cursor-pointer"
                              title="Delete Question"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Add New Preset Question form */}
              <div className="space-y-6">
                {/* Bulk Import Quick Banner */}
                <div className="bg-gradient-to-br from-indigo-50/80 via-white to-purple-50/60 border border-indigo-100 rounded-2xl p-4 shadow-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Upload className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs">Bulk Question Importer</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Import dozens of questions at once via JSON, CSV, or formatted lists.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowBulkImportModal(true)}
                    className="mt-3 w-full py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Open Bulk Import Dialog
                  </button>
                </div>

                <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
                    <Plus className="w-4 h-4 text-indigo-600" />
                    Provision New Question
                  </h4>

                  <form onSubmit={handleCreatePresetQuestion} className="space-y-3.5 text-xs">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                        Question Paper Prompt
                      </label>
                      <textarea
                        value={newQuestText}
                        onChange={(e) => setNewQuestText(e.target.value)}
                        placeholder="e.g., Analyze the recent trends in India's Foreign Direct Investment (FDI) inflows and evaluate the policies governing digital commerce..."
                        className="w-full border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 h-28 leading-relaxed resize-none text-xs"
                        maxLength={500}
                      />
                      <div className="text-right text-[10px] text-slate-400 font-mono mt-1">
                        {newQuestText.length}/500 Characters
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                          Syllabus Tag
                        </label>
                        <select
                          value={newQuestTag}
                          onChange={(e) => setNewQuestTag(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer text-xs"
                        >
                          <option value="ESI">ESI (Econ & Social)</option>
                          <option value="FM">FM (Fin & Mgmt)</option>
                          <option value="English">English Writing</option>
                          <option value="Essay">Essay Prompt</option>
                          <option value="General">General</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                          Marks Value
                        </label>
                        <select
                          value={newQuestMarks}
                          onChange={(e) => setNewQuestMarks(Number(e.target.value) as 10 | 15)}
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer text-xs"
                        >
                          <option value={10}>10 Marks (Short)</option>
                          <option value={15}>15 Marks (Detailed)</option>
                        </select>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl uppercase tracking-wider cursor-pointer shadow-xs transition-colors"
                    >
                      Authorize &amp; Deploy Question
                    </button>
                  </form>
                </div>
              </div>

              {/* Bulk Question Import Modal */}
              <BulkQuestionImportModal
                isOpen={showBulkImportModal}
                onClose={() => setShowBulkImportModal(false)}
                existingQuestions={presetQuestions || []}
                onImport={handleBulkImportQuestions}
              />

            </div>
          );
        })()}

        {/* TAB: UNLOCK CODES & AI EVALUATION QUOTAS */}
        {activeTab === 'unlock-codes' && (
          <div className="space-y-6">
            
            {/* Header Banner */}
            <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white flex items-center gap-2">
                    AI Evaluation Quotas &amp; Unlock Code Engine
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Generate promo codes and manage bonus evaluation passes for enrolled candidates
                  </p>
                </div>
              </div>

              <div className="bg-slate-800/80 border border-slate-700 text-slate-300 text-xs px-3.5 py-2 rounded-xl font-mono">
                Support: <strong className="text-white select-all">worksoheb@gmail.com</strong>
              </div>
            </div>

            {/* Grid layout for Code Generator & Code Registry */}
            <div className="grid lg:grid-cols-3 gap-6">
              
              {/* Left Column: Code Generator Form */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs h-fit space-y-4">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  Generate Unlock Pass
                </h4>

                <form onSubmit={handleCreateUnlockCode} className="space-y-3.5 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                      Unlock Code String
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newCodeVal}
                        onChange={(e) => setNewCodeVal(e.target.value)}
                        placeholder="e.g. UNLOCK2026 or SOHEB5"
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => setNewCodeVal(`RBI-${Math.floor(1000 + Math.random() * 9000)}`)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 cursor-pointer shrink-0 transition-colors"
                      >
                        Random
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                      Bonus AI Evaluations
                    </label>
                    <select
                      value={newCodeCredits}
                      onChange={(e) => setNewCodeCredits(Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
                    >
                      <option value={1}>+1 Extra Evaluation</option>
                      <option value={5}>+5 Extra Evaluations</option>
                      <option value={10}>+10 Extra Evaluations</option>
                      <option value={20}>+20 Extra Evaluations</option>
                      <option value={50}>+50 Extra Evaluations</option>
                      <option value={100}>+100 Extra Evaluations (VIP Pass)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                      Candidate Note / Description
                    </label>
                    <input
                      type="text"
                      value={newCodeDesc}
                      onChange={(e) => setNewCodeDesc(e.target.value)}
                      placeholder="e.g. Special candidate request via email"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider cursor-pointer transition-colors flex items-center justify-center gap-2 shadow-xs"
                  >
                    <Key className="w-4 h-4 text-amber-400" />
                    Save &amp; Generate Code
                  </button>
                </form>
              </div>

              {/* Right Column: Active Codes Registry */}
              <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-2">
                    <Key className="w-4 h-4 text-indigo-600" /> Active Special Unlock Codes ({unlockCodes.length})
                  </h4>
                  <span className="text-[11px] text-slate-400 font-mono">Click copy to clipboard</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 text-slate-500 uppercase text-[10px] font-mono tracking-wider border-b border-slate-200/80">
                        <th className="p-3">Unlock Code</th>
                        <th className="p-3">Bonus Value</th>
                        <th className="p-3">Description</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {unlockCodes.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="p-3">
                            <span className="font-mono font-bold text-amber-950 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md text-xs select-all">
                              {c.code}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold px-2 py-0.5 rounded-md text-[11px]">
                              +{c.bonusCredits} Evaluations
                            </span>
                          </td>
                          <td className="p-3 text-slate-600 text-xs">
                            {c.description || 'System Pass'}
                          </td>
                          <td className="p-3 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() => handleCopyCode(c.id, c.code)}
                              className="bg-indigo-50 hover:bg-indigo-100/80 text-indigo-700 font-semibold px-2.5 py-1 rounded-lg border border-indigo-200/80 text-[11px] cursor-pointer transition-colors inline-flex items-center gap-1"
                            >
                              {copiedCodeId === c.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                              {copiedCodeId === c.id ? 'Copied!' : 'Copy Code'}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteUnlockCode(c.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer inline-flex items-center"
                              title="Delete Unlock Code"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {unlockCodes.length === 0 && (
                        <tr>
                          <td colSpan={4} className="p-8 text-center text-slate-400">
                            No unlock codes generated yet. Use the form on the left to create one.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>

            {/* Candidate Evaluation Quotas Overview */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-emerald-600" /> Candidate Evaluation Quotas &amp; Bonus Pass Manager
                </h4>
                <span className="text-xs text-slate-500">Instant AI evaluation allowance grant</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 text-slate-500 uppercase text-[10px] font-mono tracking-wider border-b border-slate-200/80">
                      <th className="p-3">Candidate</th>
                      <th className="p-3">Role</th>
                      <th className="p-3">Bonus AI Credits</th>
                      <th className="p-3 text-right">Grant Bonus Allowance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => {
                      const bonus = u.extraEvaluationCredits || 0;
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="p-3">
                            <div className="font-semibold text-slate-900">{u.name}</div>
                            <div className="text-[11px] font-mono text-slate-400">@{u.username}</div>
                          </td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold uppercase ${
                              u.role === Role.ADMIN ? 'bg-purple-50 text-purple-700 border border-purple-200' : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}>
                              {u.role}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className={`font-mono font-semibold px-2.5 py-0.5 rounded-md text-xs ${
                              bonus > 0 ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-600'
                            }`}>
                              {bonus} Bonus Credits
                            </span>
                          </td>
                          <td className="p-3 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() => handleGrantCreditsToUser(u.id, 5)}
                              className="bg-emerald-50 hover:bg-emerald-100/80 text-emerald-800 border border-emerald-200 font-semibold px-3 py-1 rounded-lg text-xs cursor-pointer transition-colors"
                            >
                              +5 AI Credits
                            </button>
                            <button
                              type="button"
                              onClick={() => handleGrantCreditsToUser(u.id, 10)}
                              className="bg-indigo-50 hover:bg-indigo-100/80 text-indigo-700 border border-indigo-200 font-semibold px-3 py-1 rounded-lg text-xs cursor-pointer transition-colors"
                            >
                              +10 AI Credits
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* TAB 5: SYSTEM HEALTH & STATISTICS TELEMETRY */}
        {activeTab === 'stats' && (
          <div className="space-y-6">
            
            {/* Stats Dashboard grid */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 flex items-center gap-4 shadow-xs">
                <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <Cloud className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 font-semibold uppercase block tracking-wider">Live DB Storage</span>
                  <span className="text-xl font-bold text-slate-900 block mt-0.5">{storageUsageKb} KB</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 flex items-center gap-4 shadow-xs">
                <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 font-semibold uppercase block tracking-wider">Active Registrants</span>
                  <span className="text-xl font-bold text-slate-900 block mt-0.5">{activeUsersCount} Candidates</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 flex items-center gap-4 shadow-xs">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                  <Cpu className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 font-semibold uppercase block tracking-wider">Node Terminal Health</span>
                  <span className="text-xl font-bold text-emerald-700 block mt-0.5">99.98% OK</span>
                </div>
              </div>

              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 flex items-center gap-4 shadow-xs">
                <div className="w-11 h-11 rounded-xl bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 font-semibold uppercase block tracking-wider">Exam Volume</span>
                  <span className="text-xl font-bold text-slate-900 block mt-0.5">{attempts.length} Submissions</span>
                </div>
              </div>
            </div>

            {/* Platform Analytics Breakdown */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
              <h4 className="font-bold text-xs uppercase text-slate-700 tracking-wider mb-4 border-b border-slate-100 pb-3 flex items-center gap-2">
                <BarChart3 className="w-4.5 h-4.5 text-indigo-600" />
                Database &amp; Practice Telemetry
              </h4>

              <div className="space-y-3.5 text-xs text-slate-600">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                  <span className="text-slate-500">Most Practiced Question Prompt:</span>
                  <span className="font-semibold text-slate-900 max-w-md text-right truncate" title={getMostPracticedQuestion()}>
                    {getMostPracticedQuestion()}
                  </span>
                </div>

                <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                  <span className="text-slate-500">Most Active Candidate:</span>
                  <span className="font-semibold text-slate-900">{getMostActiveStudent()}</span>
                </div>

                <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                  <span className="text-slate-500">Authorized System Administrators:</span>
                  <span className="font-semibold text-slate-900">{users.filter(u => u.role === Role.ADMIN).length} Operator(s)</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Average Word Count Per Submission:</span>
                  <span className="font-semibold text-slate-900">
                    {(() => {
                      const countedAttempts = attempts.filter(a => a.counted !== false);
                      return countedAttempts.length > 0 ? Math.round(countedAttempts.reduce((sum, a) => sum + a.wordCount, 0) / countedAttempts.length) : 0;
                    })()} Words
                  </span>
                </div>
              </div>
            </div>

            {/* Simulated Server Logs Console */}
            <div className="bg-slate-900 text-emerald-400 p-5 rounded-2xl font-mono text-xs shadow-md border border-slate-800">
              <div className="flex items-center justify-between text-slate-400 border-b border-slate-800 pb-2.5 mb-3">
                <span className="font-bold uppercase tracking-wider text-[11px] text-slate-300">Active Kernel Audit Stream</span>
                <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-950/80 border border-emerald-800 px-2 py-0.5 rounded">ONLINE</span>
              </div>
              <div className="space-y-1.5 select-all text-xs leading-relaxed">
                <div>[SYSTEM] <span className="text-slate-500">2026-06-30T00:21:00Z</span> - Database connection authorized successfully.</div>
                <div>[AUDIT] <span className="text-slate-500">2026-06-30T00:21:02Z</span> - Autosave worker initialized on client browsers.</div>
                <div>[HTTPS] <span className="text-slate-500">2026-06-30T00:21:10Z</span> - REST API route &quot;/api/audit&quot; reporting healthy status code 200.</div>
                <div>[CRASH_PREV] <span className="text-slate-500">2026-06-30T00:21:15Z</span> - Draft sync service active. 0 conflicts resolved.</div>
                <div className="text-emerald-300 font-semibold">[OK] TERMINAL CONSOLE FULLY DEPLOYED AND SECURED. READY FOR CANDIDATES.</div>
              </div>
            </div>

          </div>
        )}

        {/* TAB: PRÉCIS PASSAGES LIBRARY */}
        {activeTab === 'precis-passages' && (
          <AdminPrecisPassagesTab
            passages={precisPassages}
            onSavePassages={onSavePrecisPassages || (() => {})}
          />
        )}

        {/* TAB: DAILY ACTIVITY GUARD & APPEALS */}
        {activeTab === 'activity' && (
          <div className="space-y-6">
            {/* Header banner */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-indigo-600" />
                  Daily Activity Guard &amp; Integrity Cockpit
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Enforces platform accessibility, unblock appeals review queue, and typing authenticity telemetry.
                </p>
              </div>
              <button
                onClick={loadActivityAdminData}
                disabled={loadingActivityData}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs px-3.5 py-2 rounded-xl border border-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingActivityData ? 'animate-spin' : ''}`} />
                {loadingActivityData ? 'Refreshing...' : 'Refresh Guard State'}
              </button>
            </div>

            {/* Sub-tab Navigation */}
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
              <button
                onClick={() => setActivitySubTab('appeals')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activitySubTab === 'appeals'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>Unblock Requests</span>
                {pendingAppealsCount > 0 && (
                  <span className="bg-amber-400 text-slate-900 text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                    {pendingAppealsCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActivitySubTab('blocked')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activitySubTab === 'blocked'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>Blocked Accounts</span>
                <span className="bg-slate-100 text-slate-600 text-[10px] font-semibold px-1.5 py-0.2 rounded-full">
                  {activityUsers.filter(u => u.activity?.activityStatus === 'blocked').length}
                </span>
              </button>

              <button
                onClick={() => setActivitySubTab('flags')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activitySubTab === 'flags'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>Integrity Flags</span>
                <span className="bg-slate-100 text-slate-600 text-[10px] font-semibold px-1.5 py-0.2 rounded-full">
                  {integrityFlags.filter(f => f.status === 'active').length}
                </span>
              </button>

              <button
                onClick={() => setActivitySubTab('settings')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activitySubTab === 'settings'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>Guard Settings &amp; Actions</span>
              </button>
            </div>

            {/* SUB-SECTION 1: UNBLOCK APPEALS QUEUE */}
            {activitySubTab === 'appeals' && (
              <div className="space-y-4">
                {/* Filter */}
                <div className="flex gap-2 text-xs">
                  {(['pending', 'all', 'approved', 'rejected'] as const).map(f => (
                    <button
                      key={f}
                      onClick={() => setAppealFilter(f)}
                      className={`px-3 py-1 rounded text-xs font-bold capitalize cursor-pointer transition-colors ${
                        appealFilter === f
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-300 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {f} {f === 'pending' ? `(${pendingAppealsCount})` : ''}
                    </button>
                  ))}
                </div>

                {appeals.filter(a => appealFilter === 'all' ? true : a.status === appealFilter).length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-lg p-12 text-center text-slate-500">
                    <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
                    <h4 className="font-bold text-slate-800 text-sm">No Unblock Requests In Queue</h4>
                    <p className="text-xs text-slate-400 mt-1">There are no appeals matching filter "{appealFilter}".</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {appeals
                      .filter(a => appealFilter === 'all' ? true : a.status === appealFilter)
                      .map(appeal => {
                        const targetUserObj = activityUsers.find(u => (u.user?.id || (u as any).id) === appeal.userId);
                        const userAttemptCount = attempts.filter(att => att.userId === appeal.userId).length;

                        return (
                          <div key={appeal.id} className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-4">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <h4 className="font-bold text-slate-900 text-sm">{targetUserObj?.user?.name || (targetUserObj as any)?.name || appeal.username}</h4>
                                  <span className="text-[11px] font-mono text-slate-400">@{appeal.username}</span>
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono uppercase ${
                                    appeal.status === 'pending'
                                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                      : appeal.status === 'approved'
                                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                        : 'bg-red-100 text-red-900 border border-red-300'
                                  }`}>
                                    {appeal.status}
                                  </span>
                                </div>
                                <span className="text-[11px] text-slate-400 font-mono mt-0.5 block">
                                  Submitted: {new Date(appeal.submittedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} (IST)
                                </span>
                              </div>

                              {/* Mini candidate history snapshot */}
                              <div className="flex items-center gap-4 text-xs font-mono bg-slate-50 px-3 py-1.5 rounded border border-slate-200">
                                <div>
                                  <span className="text-slate-400 block text-[9px] uppercase">Total Scripts</span>
                                  <span className="font-bold text-slate-900">{userAttemptCount}</span>
                                </div>
                                <div>
                                  <span className="text-slate-400 block text-[9px] uppercase">Missed Days</span>
                                  <span className="font-bold text-red-700">{targetUserObj?.activity?.missedDays || 0}</span>
                                </div>
                                <div>
                                  <span className="text-slate-400 block text-[9px] uppercase">Warnings</span>
                                  <span className="font-bold text-amber-700">{targetUserObj?.activity?.integrityWarnings || 0}</span>
                                </div>
                                <div>
                                  <span className="text-slate-400 block text-[9px] uppercase">Last Genuine</span>
                                  <span className="font-bold text-slate-700">{targetUserObj?.activity?.lastGenuineAnswerDate || 'None'}</span>
                                </div>
                              </div>
                            </div>

                            {/* Appeal Answers */}
                            <div className="space-y-3">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Candidate Written Answers:</span>
                              {(appeal.answers || []).map((ans: any, idx: number) => (
                                <div key={idx} className="bg-slate-50 p-3 rounded border border-slate-200 text-xs space-y-1">
                                  <div className="font-bold text-slate-800">{idx + 1}. {ans.question}</div>
                                  <div className="text-slate-700 italic bg-white p-2.5 rounded border border-slate-200 leading-relaxed">
                                    "{ans.answer}"
                                  </div>
                                  <div className="text-[10px] text-slate-400 font-mono">
                                    Word count: {ans.wordCount || 0} words
                                  </div>
                                </div>
                              ))}
                            </div>

                            {/* Actions / Decision Box */}
                            {appeal.status === 'pending' ? (
                              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                                <input
                                  type="text"
                                  placeholder="Admin review note (required for rejection, optional for approval)..."
                                  value={decisionNotes[appeal.id] || ''}
                                  onChange={(e) => setDecisionNotes(prev => ({ ...prev, [appeal.id]: e.target.value }))}
                                  className="flex-1 bg-white border border-slate-300 rounded px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-700"
                                />
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    onClick={() => handleDecideAppeal(appeal.id, 'approved')}
                                    disabled={processingId === appeal.id}
                                    className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-3.5 py-1.5 rounded transition-colors flex items-center gap-1 cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Unblock
                                  </button>
                                  <button
                                    onClick={() => handleDecideAppeal(appeal.id, 'rejected')}
                                    disabled={processingId === appeal.id}
                                    className="bg-red-700 hover:bg-red-800 text-white font-bold text-xs px-3.5 py-1.5 rounded transition-colors flex items-center gap-1 cursor-pointer"
                                  >
                                    <XCircle className="w-3.5 h-3.5" /> Reject Appeal
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 font-mono flex items-center justify-between">
                                <span>
                                  Decided by <strong>{appeal.decidedBy}</strong> on{' '}
                                  {appeal.decidedAt ? new Date(appeal.decidedAt).toLocaleString('en-IN') : 'N/A'}
                                </span>
                                {appeal.decisionNote && (
                                  <span className="italic text-slate-700">"{appeal.decisionNote}"</span>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            )}

            {/* SUB-SECTION 2: BLOCKED ACCOUNTS */}
            {activitySubTab === 'blocked' && (
              <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-4">
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Lock className="w-4 h-4 text-red-700" />
                  Currently Writing-Blocked Accounts
                </h4>

                {activityUsers.filter(u => u.activity?.activityStatus === 'blocked').length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    No student accounts are currently blocked from writing.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-100 text-slate-600 font-mono uppercase border-b border-slate-200">
                          <th className="py-2.5 px-3 font-bold">Candidate</th>
                          <th className="py-2.5 px-3 font-bold">Blocked At</th>
                          <th className="py-2.5 px-3 font-bold">Missed Days</th>
                          <th className="py-2.5 px-3 font-bold">Times Blocked</th>
                          <th className="py-2.5 px-3 font-bold">Integrity Warnings</th>
                          <th className="py-2.5 px-3 font-bold">Admin Note</th>
                          <th className="py-2.5 px-3 font-bold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activityUsers
                          .filter(u => u.activity?.activityStatus === 'blocked')
                          .map((item, idx) => {
                            const user = item.user || (item as any);
                            const activity = item.activity || (item as any).activity || {};
                            const userId = user?.id || (item as any).id || `user-${idx}`;
                            return (
                              <tr key={userId} className="hover:bg-slate-50">
                                <td className="py-2.5 px-3">
                                  <div className="font-bold text-slate-900">{user?.name || (item as any)?.name || 'Unknown Candidate'}</div>
                                  <span className="text-[10px] text-slate-400 font-mono">@{user?.username || (item as any)?.username || '—'}</span>
                                </td>
                                <td className="py-2.5 px-3 font-mono text-slate-600">
                                  {activity.blockedAt ? new Date(activity.blockedAt).toLocaleString('en-IN') : 'N/A'}
                                </td>
                                <td className="py-2.5 px-3 font-mono font-bold text-red-700">
                                  {activity.missedDays ?? 0}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-slate-700">
                                  {activity.blockCount ?? 0}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-amber-700">
                                  {activity.integrityWarnings ?? 0}
                                </td>
                                <td className="py-2.5 px-3 text-slate-600 italic max-w-xs truncate">
                                  {activity.adminNote || '—'}
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <div className="flex items-center justify-end gap-2">
                                    <button
                                      onClick={() => handleManualBlock(userId, 'unblock')}
                                      className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold px-2 py-1 rounded text-[11px] cursor-pointer"
                                    >
                                      Unblock
                                    </button>
                                    <button
                                      onClick={() => handlePauseGuard(userId)}
                                      className="bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300 font-bold px-2 py-1 rounded text-[11px] cursor-pointer"
                                    >
                                      Pause 7d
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

            {/* SUB-SECTION 3: INTEGRITY FLAGS */}
            {activitySubTab === 'flags' && (
              <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    Typing Authenticity & Integrity Flags
                  </h4>
                  <span className="text-[11px] text-slate-400 font-mono">
                    Admin-Only Metrics (Hidden from Candidates)
                  </span>
                </div>

                {integrityFlags.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    No integrity flags recorded. All attempts have passed typing authenticity verification.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {integrityFlags.map(flag => {
                      const reasons: string[] = flag.reasonCodes || (flag as any).reasons || [];
                      const flagStatus = (flag as any).status || (flag.adminDecision ? (flag.adminDecision === 'genuine' ? 'genuine' : 'dismissed') : 'active');
                      const flagUsername = (flag as any).username || (users.find(u => u.id === flag.userId)?.username) || flag.userId;
                      const wpm = flag.computedWpm ?? (flag as any).clientMeta?.wpm ?? 0;
                      const pasteAttempts = flag.counters?.pasteAttempts ?? (flag as any).clientMeta?.pasteAttempts ?? 0;
                      const dropEvents = flag.counters?.dropEvents ?? (flag as any).clientMeta?.dropEvents ?? 0;
                      const maxSingleInsert = flag.counters?.maxSingleInsertChars ?? (flag as any).clientMeta?.maxSingleInsertChars ?? 0;
                      const trackedDelta = flag.counters?.trackedDeltaLength ?? (flag as any).clientMeta?.trackedDeltaLength ?? 0;

                      return (
                        <div key={flag.id} className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3 text-xs">
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
                            <div>
                              <span className="font-bold text-slate-900">{flag.studentName || 'Candidate'}</span>
                              <span className="text-slate-400 font-mono ml-2 text-[11px]">@{flagUsername}</span>
                              <span className="text-slate-400 ml-2 font-mono text-[10px]">
                                {new Date(flag.createdAt).toLocaleString('en-IN')}
                              </span>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                              flagStatus === 'active'
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : flagStatus === 'dismissed'
                                  ? 'bg-slate-200 text-slate-700'
                                  : 'bg-emerald-100 text-emerald-800'
                            }`}>
                              {flagStatus === 'active' ? 'Active Flag' : flagStatus}
                            </span>
                          </div>

                          {/* Reason badges */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-bold uppercase text-slate-400">Triggered Rules:</span>
                            {reasons.length === 0 ? (
                              <span className="text-slate-400 font-mono text-[10px]">Unspecified</span>
                            ) : (
                              reasons.map((r: string) => (
                                <span key={r} className="bg-red-100 text-red-800 border border-red-200 font-mono px-1.5 py-0.2 rounded text-[10px] font-bold">
                                  {r}
                                </span>
                              ))
                            )}
                          </div>

                          {/* Admin-only metrics breakdown */}
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 bg-white p-3 rounded border border-slate-200 font-mono text-[11px]">
                            <div>
                              <span className="text-slate-400 block text-[9px] uppercase">Calculated Speed</span>
                              <span className="font-bold text-slate-900">{wpm} WPM</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[9px] uppercase">Pastes Detected</span>
                              <span className="font-bold text-red-700">{pasteAttempts}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[9px] uppercase">Drop Events</span>
                              <span className="font-bold text-red-700">{dropEvents}</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[9px] uppercase">Max Single Insert</span>
                              <span className="font-bold text-slate-900">{maxSingleInsert} chars</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[9px] uppercase">Tracked Delta</span>
                              <span className="font-bold text-slate-900">{trackedDelta} chars</span>
                            </div>
                          </div>

                          {/* Flag decisions */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                            <button
                              onClick={() => handleResetWarnings(flag.userId)}
                              className="text-slate-500 hover:text-slate-900 underline text-[11px] cursor-pointer"
                            >
                              Reset User Warnings Counter
                            </button>

                            {flagStatus === 'active' && (
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => handleDecideFlag(flag.id, 'mark_genuine')}
                                  disabled={processingId === flag.id}
                                  className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-3 py-1 rounded text-[11px] transition-colors cursor-pointer"
                                >
                                  Mark as Genuine (Count Attempt)
                                </button>
                                <button
                                  onClick={() => handleDecideFlag(flag.id, 'dismiss')}
                                  disabled={processingId === flag.id}
                                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-3 py-1 rounded text-[11px] transition-colors cursor-pointer"
                                >
                                  Dismiss Flag
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* SUB-SECTION 4: GUARD SETTINGS & ACTIONS */}
            {activitySubTab === 'settings' && (
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Rules Overview */}
                <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-4">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-700" />
                    Daily Activity Guard Configuration
                  </h4>
                  <div className="space-y-2 text-xs text-slate-600">
                    <div className="flex justify-between border-b border-slate-100 pb-2">
                      <span>Inactivity Block Window:</span>
                      <span className="font-bold font-mono text-slate-900">5 Completed IST Days</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-2">
                      <span>Server Reference Timezone:</span>
                      <span className="font-bold font-mono text-slate-900">Asia/Kolkata (IST)</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-2">
                      <span>Minimum Counted Words:</span>
                      <span className="font-bold font-mono text-slate-900">100 Words (60 Précis)</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-2">
                      <span>Appeal Cooldown After Rejection:</span>
                      <span className="font-bold font-mono text-slate-900">12 Hours</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Writing Block Scope:</span>
                      <span className="font-bold text-slate-900">Terminal & Précis writing only (browsing open)</span>
                    </div>
                  </div>
                </div>

                {/* Quick Administrative Action */}
                <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-4">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-indigo-700" />
                    Manual Account Guard Overrides
                  </h4>
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">Select Candidate</label>
                      <select
                        value={selectedActionUserId}
                        onChange={(e) => setSelectedActionUserId(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded p-2 text-xs text-slate-800"
                      >
                        <option value="">-- Select Candidate Account --</option>
                        {users.filter(u => u.role === Role.STUDENT).map(u => (
                          <option key={u.id} value={u.id}>
                            {u.name} (@{u.username})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase">Pause Days</label>
                        <input
                          type="number"
                          min={1}
                          max={30}
                          value={pauseDurationDays}
                          onChange={(e) => setPauseDurationDays(Number(e.target.value))}
                          className="w-full bg-white border border-slate-300 rounded p-1.5 text-xs font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!selectedActionUserId) {
                              alert("Please select a candidate first.");
                              return;
                            }
                            handlePauseGuard(selectedActionUserId);
                          }}
                          className="w-full bg-blue-700 hover:bg-blue-800 text-white font-bold p-1.5 rounded text-xs transition-colors cursor-pointer"
                        >
                          Pause Guard
                        </button>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase">Block Reason</label>
                        <input
                          type="text"
                          placeholder="Reason..."
                          value={manualBlockReason}
                          onChange={(e) => setManualBlockReason(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded p-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!selectedActionUserId) {
                              alert("Please select a candidate first.");
                              return;
                            }
                            handleManualBlock(selectedActionUserId, 'block');
                          }}
                          className="w-full bg-red-700 hover:bg-red-800 text-white font-bold p-1.5 rounded text-xs transition-colors cursor-pointer"
                        >
                          Manual Block
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Appeal Questions Editor */}
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                        <FileText className="w-4 h-4 text-amber-600" />
                        Unblock Appeal Questions (3 to 5 Questions)
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Candidates must answer every active question (15–150 words per response, copy-paste disabled) to submit an unblock appeal.
                      </p>
                    </div>

                    {editingQuestions.length < 5 && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingQuestions(prev => [
                            ...prev,
                            { id: `aq-${Date.now()}`, question: '', order: prev.length + 1, active: true }
                          ]);
                        }}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs px-3 py-1.5 rounded border border-slate-300 flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Question
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    {editingQuestions.map((q, idx) => (
                      <div key={q.id} className="flex items-center gap-3 bg-slate-50 p-2.5 rounded border border-slate-200">
                        <span className="font-mono font-bold text-xs text-slate-500 w-6">#{idx + 1}</span>
                        <input
                          type="text"
                          value={q.question}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditingQuestions(prev => prev.map((item, i) => i === idx ? { ...item, question: val } : item));
                          }}
                          placeholder="Type appeal question prompt..."
                          className="flex-1 bg-white border border-slate-300 rounded px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-700"
                        />
                        {editingQuestions.length > 3 && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingQuestions(prev => prev.filter((_, i) => i !== idx));
                            }}
                            className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                            title="Delete question"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={handleSaveQuestions}
                      className="bg-blue-800 hover:bg-blue-900 text-white font-bold text-xs px-5 py-2 rounded shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Save Appeal Questions
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 10: CANDIDATE LOGIN NOTICE POP-UP */}
        {activeTab === 'notice' && (
          <AdminNoticeTab currentUser={currentUser} />
        )}

        {/* TAB 11: CANDIDATE LAST LOGIN ACTIVITY AUDIT */}
        {activeTab === 'login-activity' && (
          <AdminLoginActivityTab currentUser={currentUser} />
        )}

        {/* TAB 12: TEST SERIES CURRICULUM & QUESTION BANK */}
        {activeTab === 'test-series' && (
          <AdminTestSeries adminUser={currentUser} />
        )}

        {/* TAB 13: CANDIDATE ANSWER-WRITING LEVELS & RANKS */}
        {activeTab === 'ranks' && (
          <AdminRanksTab />
        )}

        {/* TAB 14: RBI AI EVALUATION CONTROLLER */}
        {activeTab === 'ai-evaluation' && (
          <AiEvaluationAdminTab currentUser={currentUser} />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200/90 py-4 text-center text-xs text-slate-500 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 font-sans flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Notice: This is a secure system administration viewport. All actions are catalogued.</span>
          <span className="font-semibold text-slate-600">
            lets crack it together <a href="https://telegram.dog/precious_sou1" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-700 hover:underline">@Aksofnight</a>
          </span>
        </div>
      </footer>
    </div>
  </div>

  {/* 4. Mobile Navigation Bottom Sheet Modal (under 900px) */}
  {isMobileNavOpen && (
    <div className="fixed inset-0 z-50 min-[900px]:hidden">
      {/* Dimmed Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
        onClick={() => setIsMobileNavOpen(false)}
      />

      {/* Bottom Sheet Drawer */}
      <div className="fixed inset-x-0 bottom-0 max-h-[85vh] bg-white rounded-t-3xl shadow-2xl border-t border-slate-200 flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-200">
        <div className="p-4 pb-2 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-indigo-600"></div>
            <span className="text-sm font-bold text-slate-900">Admin Cockpit Navigation</span>
          </div>
          <button
            onClick={() => setIsMobileNavOpen(false)}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close Navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {NAV_GROUPS.map(group => (
            <div key={group.name} className="space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 mb-1">
                {group.name}
              </div>
              {group.tabs.map(tab => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                const fullLabel = getTabFullLabel(tab.id);
                const hasAttention = getTabAttention(tab.id);

                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      handleTabChange(tab.id);
                      setIsMobileNavOpen(false);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`w-full min-h-[48px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/80 font-bold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                      <span className="text-xs">{fullLabel}</span>
                    </div>

                    {hasAttention && (
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="p-3 bg-slate-50 border-t border-slate-100 text-center">
          <span className="text-[11px] text-slate-400">Tap any section to switch viewport instantly</span>
        </div>
      </div>
    </div>
  )}

  {/* EDIT PRESET QUESTION MODAL */}
  {editingPresetQuestion && (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl max-w-lg w-full space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Edit className="w-4 h-4 text-indigo-600" />
            Edit RBI Grade B Question
          </h3>
          <button
            onClick={() => setEditingPresetQuestion(null)}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSaveEditedPresetQuestion} className="space-y-4 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
              Question Prompt Text
            </label>
            <textarea
              value={editQuestText}
              onChange={(e) => setEditQuestText(e.target.value)}
              placeholder="Enter full descriptive question prompt..."
              className="w-full border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 h-36 leading-relaxed text-xs"
              maxLength={1000}
            />
            <div className="text-right text-[10px] text-slate-400 font-mono mt-1">
              {editQuestText.length}/1000 Characters
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                Syllabus Tag
              </label>
              <select
                value={editQuestTag}
                onChange={(e) => setEditQuestTag(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer text-xs"
              >
                <option value="ESI">ESI (Econ & Social)</option>
                <option value="FM">FM (Fin & Mgmt)</option>
                <option value="English">English Writing</option>
                <option value="Essay">Essay Prompt</option>
                <option value="General">General</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                Marks Value
              </label>
              <select
                value={editQuestMarks}
                onChange={(e) => setEditQuestMarks(Number(e.target.value) as 10 | 15)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer text-xs"
              >
                <option value={10}>10 Marks (Short)</option>
                <option value={15}>15 Marks (Detailed)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setEditingPresetQuestion(null)}
              className="px-4 py-2 border border-slate-200 text-slate-600 font-semibold rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-xs transition-all cursor-pointer"
            >
              Save Changes & Sync Real-Time
            </button>
          </div>
        </form>
      </div>
    </div>
  )}
</div>
  );
}
