/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  ShieldCheck,
  Users,
  FileText,
  Sliders,
  BookOpen,
  Play,
  History,
  Settings,
  RefreshCw,
  Search,
  Check,
  X,
  AlertTriangle,
  Upload,
  Plus,
  Trash2,
  DollarSign,
  Activity,
  Layers,
  Award
} from 'lucide-react';
import { User } from '../types';
import { AiEvalConfig, AiEvalRef, AiEvalLog, MarkingSchemePreset } from '../types/aiEval';

interface AiEvaluationAdminTabProps {
  currentUser: User;
}

export default function AiEvaluationAdminTab({ currentUser }: AiEvaluationAdminTabProps) {
  const [subTab, setSubTab] = useState<'access' | 'instructions' | 'scheme' | 'refs' | 'test' | 'logs' | 'settings'>('access');

  // Config & State
  const [config, setConfig] = useState<AiEvalConfig | null>(null);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [refs, setRefs] = useState<AiEvalRef[]>([]);
  const [logs, setLogs] = useState<AiEvalLog[]>([]);
  const [usageStats, setUsageStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Search & Bulk State in Access tab
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [bulkQuotaVal, setBulkQuotaVal] = useState<number>(5);

  // Instructions state
  const [instructionsText, setInstructionsText] = useState('');

  // Reference creation state
  const [newRefTitle, setNewRefTitle] = useState('');
  const [newRefKind, setNewRefKind] = useState<'marking_framework' | 'fact_sheet' | 'model_answers' | 'examiner_notes'>('marking_framework');
  const [newRefPaper, setNewRefPaper] = useState<string[]>(['ESI', 'FM']);
  const [newRefTopics, setNewRefTopics] = useState('');
  const [newRefText, setNewRefText] = useState('');
  const [isExtractingPdf, setIsExtractingPdf] = useState(false);

  // Test Run state
  const [testQuestion, setTestQuestion] = useState('Critically examine the transmission mechanism of RBI monetary policy in India and highlight the structural bottlenecks.');
  const [testMarks, setTestMarks] = useState<10 | 15>(15);
  const [testTag, setTestTag] = useState('FM');
  const [testAnswer, setTestAnswer] = useState(
    'Monetary policy transmission in India refers to the process through which policy repo rate changes decided by the Monetary Policy Committee (MPC) affect bank lending rates, aggregate demand, and inflation.\n\nKey channels include the Interest Rate Channel, Credit Channel, and Exchange Rate Channel. However, monetary transmission faces structural impediments such as high share of fixed-rate deposits in commercial banks, small savings rate rigidity, and legacy non-performing assets (NPAs). The introduction of the External Benchmark Lending Rate (EBLR) linked to repo rate in 2019 has significantly improved transmission in fresh loans.'
  );
  const [testRunning, setTestRunning] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setNotice({ type, message });
    setTimeout(() => setNotice(null), 4000);
  };

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [cfgRes, accRes, refsRes, logsRes, usageRes] = await Promise.all([
        fetch('/api/ai-eval/admin/config'),
        fetch('/api/ai-eval/admin/access'),
        fetch('/api/ai-eval/admin/refs'),
        fetch('/api/ai-eval/admin/logs'),
        fetch('/api/ai-eval/admin/usage')
      ]);

      if (cfgRes.ok) {
        const cData = await cfgRes.json();
        setConfig(cData.config);
        setInstructionsText(cData.config?.adminInstructions || '');
      }
      if (accRes.ok) {
        const aData = await accRes.json();
        setCandidates(aData.candidates || []);
      }
      if (refsRes.ok) {
        const rData = await refsRes.json();
        setRefs(rData.refs || []);
      }
      if (logsRes.ok) {
        const lData = await logsRes.json();
        setLogs(lData.logs || []);
      }
      if (usageRes.ok) {
        const uData = await usageRes.json();
        setUsageStats(uData);
      }
    } catch (e: any) {
      showNotice('error', 'Failed to connect to AI evaluation admin service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Update Config helper
  const handleSaveConfig = async (partialConfig: Partial<AiEvalConfig>) => {
    try {
      const res = await fetch('/api/ai-eval/admin/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: partialConfig })
      });
      const data = await res.json();
      if (res.ok && data.config) {
        setConfig(data.config);
        showNotice('success', 'Configuration updated successfully.');
      } else {
        showNotice('error', data.error || 'Failed to update configuration.');
      }
    } catch (e: any) {
      showNotice('error', 'Network error updating configuration.');
    }
  };

  // Toggle user access
  const handleToggleUser = async (userId: string, currentStatus: boolean) => {
    try {
      const res = await fetch('/api/ai-eval/admin/access/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, allowed: !currentStatus })
      });
      if (res.ok) {
        setCandidates(prev =>
          prev.map(c => {
            if (c.id === userId) {
              return { ...c, access: { ...c.access, allowed: !currentStatus } };
            }
            return c;
          })
        );
        showNotice('success', `Access ${!currentStatus ? 'granted' : 'revoked'}.`);
      }
    } catch {
      showNotice('error', 'Failed to toggle candidate access.');
    }
  };

  // Update candidate quota
  const handleUpdateQuota = async (userId: string, newQuota: number) => {
    try {
      const res = await fetch('/api/ai-eval/admin/access/quota', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, monthlyQuota: newQuota })
      });
      if (res.ok) {
        setCandidates(prev =>
          prev.map(c => {
            if (c.id === userId) {
              return { ...c, access: { ...c.access, monthlyQuota: newQuota } };
            }
            return c;
          })
        );
        showNotice('success', 'Candidate quota updated.');
      }
    } catch {
      showNotice('error', 'Failed to update quota.');
    }
  };

  // Bulk Access Action
  const handleBulkAction = async (action: 'allow' | 'revoke' | 'set_quota') => {
    if (selectedUserIds.length === 0) {
      alert('Please select at least one candidate.');
      return;
    }
    try {
      const res = await fetch('/api/ai-eval/admin/access/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userIds: selectedUserIds,
          action,
          quota: action === 'set_quota' ? bulkQuotaVal : undefined
        })
      });
      if (res.ok) {
        showNotice('success', `Bulk update applied to ${selectedUserIds.length} candidates.`);
        setSelectedUserIds([]);
        loadAllData();
      }
    } catch {
      showNotice('error', 'Bulk action failed.');
    }
  };

  // Save Instructions
  const handleSaveInstructions = async () => {
    if (!instructionsText.trim()) return;
    await handleSaveConfig({ adminInstructions: instructionsText.trim() });
  };

  // Reset Instructions
  const handleResetInstructions = async () => {
    if (!confirm('Reset instructions to official RBI Chief Examiner benchmark?')) return;
    try {
      const res = await fetch('/api/ai-eval/admin/config/reset-instructions', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.config) {
        setConfig(data.config);
        setInstructionsText(data.config.adminInstructions);
        showNotice('success', 'Reset instructions to standard RBI defaults.');
      }
    } catch {
      showNotice('error', 'Failed to reset instructions.');
    }
  };

  // Handle PDF upload for references
  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsExtractingPdf(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = reader.result as string;
        const res = await fetch('/api/ai-eval/admin/refs/extract-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ base64Data: base64, fileName: file.name })
        });
        const data = await res.json();
        if (res.ok && data.extractedText) {
          setNewRefText(data.extractedText);
          if (!newRefTitle) setNewRefTitle(file.name.replace(/\.[^/.]+$/, ''));
          showNotice('success', `Extracted ${data.charCount} characters from PDF.`);
        } else {
          showNotice('error', data.error || 'Failed to extract text from PDF.');
        }
      } catch (err: any) {
        showNotice('error', 'PDF extraction failed: ' + err.message);
      } finally {
        setIsExtractingPdf(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Add Reference
  const handleAddRef = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRefTitle.trim() || !newRefText.trim()) {
      alert('Title and text content are required.');
      return;
    }
    const topicArr = newRefTopics.split(',').map(t => t.trim()).filter(Boolean);
    try {
      const res = await fetch('/api/ai-eval/admin/refs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newRefTitle.trim(),
          kind: newRefKind,
          paperTags: newRefPaper,
          topicTags: topicArr,
          extractedText: newRefText.trim()
        })
      });
      const data = await res.json();
      if (res.ok && data.ref) {
        setRefs([data.ref, ...refs]);
        setNewRefTitle('');
        setNewRefText('');
        setNewRefTopics('');
        showNotice('success', 'Reference material saved to library.');
      }
    } catch {
      showNotice('error', 'Failed to save reference.');
    }
  };

  // Delete Reference
  const handleDeleteRef = async (id: string) => {
    if (!confirm('Delete this reference?')) return;
    try {
      const res = await fetch(`/api/ai-eval/admin/refs/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setRefs(refs.filter(r => r.id !== id));
        showNotice('success', 'Reference deleted.');
      }
    } catch {
      showNotice('error', 'Failed to delete reference.');
    }
  };

  // Run Test Evaluation
  const handleRunTest = async () => {
    if (!testQuestion.trim() || !testAnswer.trim()) {
      alert('Question and sample answer text are required.');
      return;
    }
    setTestRunning(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/ai-eval/admin/test-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: testQuestion,
          marks: testMarks,
          tag: testTag,
          answer: testAnswer
        })
      });
      const data = await res.json();
      if (res.ok && data.result) {
        setTestResult(data.result);
        showNotice('success', 'Test run completed successfully!');
      } else {
        showNotice('error', data.error || 'Test run failed.');
      }
    } catch (e: any) {
      showNotice('error', 'Test run error: ' + e.message);
    } finally {
      setTestRunning(false);
    }
  };

  const filteredCandidates = candidates.filter(c => {
    const q = searchQuery.toLowerCase();
    return (
      (c.username || '').toLowerCase().includes(q) ||
      (c.name || '').toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-10 text-center border border-slate-200">
        <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto mb-3" />
        <p className="text-xs font-bold text-slate-700">Loading AI Evaluation Management Control Room...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Notice Banner */}
      {notice && (
        <div className={`p-4 rounded-xl text-xs font-bold flex items-center gap-2 animate-in fade-in ${notice.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-rose-50 border border-rose-200 text-rose-800'}`}>
          {notice.type === 'success' ? <Check className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />}
          <span>{notice.message}</span>
        </div>
      )}

      {/* 1. MASTER SWITCH & EXECUTIVE CONTROLS */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 animate-pulse" />
            <h3 className="font-bold text-base text-slate-900 font-display">
              RBI Phase II AI Evaluation Controller
            </h3>
          </div>
          <p className="text-xs text-slate-500 max-w-xl">
            Global master switch: When disabled, no student can view the evaluation tab or request evaluation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
            <span className="text-xs font-bold text-slate-700">Master Switch:</span>
            <button
              onClick={() => handleSaveConfig({ masterEnabled: !config?.masterEnabled })}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                config?.masterEnabled
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-300 text-slate-700'
              }`}
            >
              {config?.masterEnabled ? 'ACTIVE (ON)' : 'PAUSED (OFF)'}
            </button>
          </div>

          <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
            <span className="text-xs font-bold text-slate-700">Allow All Approved Students:</span>
            <button
              onClick={() => handleSaveConfig({ allowAllApprovedStudents: !config?.allowAllApprovedStudents })}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                config?.allowAllApprovedStudents
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {config?.allowAllApprovedStudents ? 'YES (ALL)' : 'NO (RESTRICTED)'}
            </button>
          </div>
        </div>
      </div>

      {/* 2. SUB-NAV TABS */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-slate-200 pb-2">
        {[
          { id: 'access', label: 'Candidate Access', icon: Users, badge: candidates.filter(c => c.access?.allowed).length },
          { id: 'instructions', label: 'Examiner Instructions', icon: FileText },
          { id: 'scheme', label: 'Marking Schemes', icon: Award },
          { id: 'refs', label: 'Reference Library', icon: BookOpen, badge: refs.length },
          { id: 'test', label: 'Test Run Simulator', icon: Play },
          { id: 'logs', label: 'Audit Logs & Usage', icon: History },
          { id: 'settings', label: 'Engine Settings', icon: Settings }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'}`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 3. SUB-TAB CONTENT */}

      {/* SUB-TAB 1: ACCESS CONTROL */}
      {subTab === 'access' && (
        <div className="space-y-4">
          {/* Search & Bulk Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search candidates by name or username..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 pl-9 pr-3 py-1.5 rounded-xl text-xs focus:bg-white focus:outline-indigo-600 text-slate-900"
              />
            </div>

            {selectedUserIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl text-xs">
                <span className="font-bold text-indigo-900">{selectedUserIds.length} selected:</span>
                <button
                  onClick={() => handleBulkAction('allow')}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 py-1 rounded-lg"
                >
                  Allow Selected
                </button>
                <button
                  onClick={() => handleBulkAction('revoke')}
                  className="bg-rose-600 hover:bg-rose-700 text-white font-bold px-2.5 py-1 rounded-lg"
                >
                  Revoke Selected
                </button>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={bulkQuotaVal}
                    onChange={e => setBulkQuotaVal(Number(e.target.value) || 5)}
                    className="w-12 bg-white border border-indigo-200 px-1.5 py-0.5 rounded text-xs text-center"
                  />
                  <button
                    onClick={() => handleBulkAction('set_quota')}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-2.5 py-1 rounded-lg"
                  >
                    Set Quota
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-slate-500 font-mono uppercase text-[10px] border-b border-slate-200">
                  <tr>
                    <th className="p-3 w-10">
                      <input
                        type="checkbox"
                        checked={selectedUserIds.length > 0 && selectedUserIds.length === filteredCandidates.length}
                        onChange={e => {
                          if (e.target.checked) setSelectedUserIds(filteredCandidates.map(c => c.id));
                          else setSelectedUserIds([]);
                        }}
                      />
                    </th>
                    <th className="p-3">Candidate</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">AI Evaluation Access</th>
                    <th className="p-3">Monthly Quota</th>
                    <th className="p-3">Used / Limit</th>
                    <th className="p-3">Scripts / Evals</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCandidates.map(candidate => {
                    const isSelected = selectedUserIds.includes(candidate.id);
                    const isAllowed = candidate.access?.allowed || config?.allowAllApprovedStudents;

                    return (
                      <tr key={candidate.id} className="hover:bg-slate-50/80">
                        <td className="p-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={e => {
                              if (e.target.checked) setSelectedUserIds([...selectedUserIds, candidate.id]);
                              else setSelectedUserIds(selectedUserIds.filter(id => id !== candidate.id));
                            }}
                          />
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900">{candidate.name}</div>
                          <div className="text-[10px] font-mono text-slate-400">@{candidate.username}</div>
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase font-mono ${
                            candidate.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {candidate.status}
                          </span>
                        </td>
                        <td className="p-3">
                          <button
                            onClick={() => handleToggleUser(candidate.id, candidate.access?.allowed)}
                            className={`px-3 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                              isAllowed
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                            }`}
                          >
                            {isAllowed ? '✓ ALLOWED' : '✕ BLOCKED'}
                          </button>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              defaultValue={candidate.access?.monthlyQuota || 5}
                              onBlur={e => handleUpdateQuota(candidate.id, Number(e.target.value) || 5)}
                              className="w-14 bg-slate-50 border border-slate-200 px-2 py-1 rounded text-xs text-center font-mono focus:bg-white"
                            />
                            <span className="text-[10px] text-slate-400">/ mo</span>
                          </div>
                        </td>
                        <td className="p-3 font-mono">
                          <span className="font-bold text-slate-900">{candidate.access?.usedThisPeriod || 0}</span>
                          <span className="text-slate-400"> / {candidate.access?.monthlyQuota || 5}</span>
                        </td>
                        <td className="p-3 font-mono text-[11px]">
                          <span>{candidate.totalAttempts} scripts</span>
                          <span className="text-slate-400"> • {candidate.totalEvaluations} evaluated</span>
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

      {/* SUB-TAB 2: INSTRUCTIONS */}
      {subTab === 'instructions' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h4 className="font-bold text-sm text-slate-900 font-display">
                Chief Examiner Evaluation Prompt &amp; Instructions
              </h4>
              <p className="text-xs text-slate-500">
                Current Version: v{config?.adminInstructionsVersion || 1} • Injected as the core system persona into every evaluation.
              </p>
            </div>
            <button
              onClick={handleResetInstructions}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-200 cursor-pointer"
            >
              Reset to RBI Standard
            </button>
          </div>

          <textarea
            rows={14}
            value={instructionsText}
            onChange={e => setInstructionsText(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs font-mono text-slate-800 leading-relaxed focus:bg-white focus:outline-indigo-600"
          />

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-mono text-slate-400">
              {instructionsText.length} characters
            </span>
            <button
              onClick={handleSaveInstructions}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-5 py-2 rounded-xl shadow-xs cursor-pointer active:scale-95 transition-all"
            >
              Save New Version
            </button>
          </div>

          {/* Version History */}
          {config?.instructionHistory && config.instructionHistory.length > 0 && (
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <h5 className="font-bold text-xs uppercase font-mono text-slate-500">
                Version History (Last {config.instructionHistory.length})
              </h5>
              <div className="divide-y divide-slate-100 text-xs">
                {config.instructionHistory.map((item, idx) => (
                  <div key={idx} className="py-2 flex items-center justify-between text-slate-600">
                    <span className="font-bold font-mono">v{item.version}</span>
                    <span className="truncate max-w-md text-slate-500">{item.text.slice(0, 70)}...</span>
                    <span className="text-[10px] text-slate-400">{new Date(item.updatedAt).toLocaleString()} ({item.updatedBy})</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: MARKING SCHEME */}
      {subTab === 'scheme' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
            <h4 className="font-bold text-sm text-slate-900 font-display">
              Active Marking Scheme Preset
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {config?.schemePresets.map(preset => {
                const isActive = config.activeSchemePresetId === preset.id;
                return (
                  <div
                    key={preset.id}
                    onClick={() => handleSaveConfig({ activeSchemePresetId: preset.id })}
                    className={`p-5 rounded-2xl border-2 transition-all cursor-pointer space-y-3 ${
                      isActive
                        ? 'border-indigo-600 bg-indigo-50/50 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900">{preset.name}</span>
                      {isActive && <span className="bg-indigo-600 text-white text-[10px] font-mono px-2 py-0.5 rounded-full font-bold">ACTIVE</span>}
                    </div>
                    <p className="text-xs text-slate-500 leading-normal">{preset.description}</p>
                    <div className="space-y-1 pt-2 border-t border-slate-100 text-xs font-mono">
                      {preset.criteria.map(c => (
                        <div key={c.id} className="flex justify-between text-slate-600">
                          <span>{c.name}</span>
                          <span className="font-bold">{c.weightPercent}% (15m: {c.marks15}m • 10m: {c.marks10}m)</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Word Limit Band Configuration */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="space-y-0.5">
              <h4 className="font-bold text-sm text-slate-900 font-display">
                Server-Computed Word Limit Bands
              </h4>
              <p className="text-xs text-slate-500">
                Word-limit scores are computed deterministically by server using written/target ratio (standard 15 marks = 600 words; 10 marks = 400 words).
              </p>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
              <table className="w-full text-left">
                <thead className="bg-slate-50 uppercase font-mono text-[10px] text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="p-3">Band Range</th>
                    <th className="p-3">Awarded %</th>
                    <th className="p-3">15m Max (2.25)</th>
                    <th className="p-3">10m Max (1.50)</th>
                    <th className="p-3">Examiner Classification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {config?.wordLimitBands.map((b, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-slate-800">{Math.round(b.minRatio * 100)}% to {Math.round(b.maxRatio * 100)}%</td>
                      <td className="p-3 text-indigo-600 font-bold">{b.scorePercent}%</td>
                      <td className="p-3">{Math.round((2.25 * (b.scorePercent / 100)) * 4) / 4} marks</td>
                      <td className="p-3">{Math.round((1.50 * (b.scorePercent / 100)) * 4) / 4} marks</td>
                      <td className="p-3 font-sans text-slate-600">{b.label}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: REFERENCE LIBRARY */}
      {subTab === 'refs' && (
        <div className="space-y-6">
          {/* Add Reference Form */}
          <form onSubmit={handleAddRef} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
            <h4 className="font-bold text-sm text-slate-900 font-display">
              Add Reference Framework / Fact Sheet / Model Answer
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Document Title</label>
                <input
                  type="text"
                  placeholder="e.g. RBI Annual Report 2025-26 Highlights"
                  value={newRefTitle}
                  onChange={e => setNewRefTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs text-slate-900 focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Category Kind</label>
                <select
                  value={newRefKind}
                  onChange={e => setNewRefKind(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs text-slate-900 focus:bg-white"
                >
                  <option value="marking_framework">Marking Framework</option>
                  <option value="fact_sheet">Fact Sheet &amp; Data Matrix</option>
                  <option value="model_answers">Model Answers Pool</option>
                  <option value="examiner_notes">Examiner Grading Notes</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Topic Tags (comma separated)</label>
                <input
                  type="text"
                  placeholder="e.g. monetary policy, inflation, repo, cpi"
                  value={newRefTopics}
                  onChange={e => setNewRefTopics(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs text-slate-900 focus:bg-white"
                />
              </div>
            </div>

            {/* PDF Upload button */}
            <div className="flex items-center gap-3">
              <label className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-200 cursor-pointer flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                <span>{isExtractingPdf ? 'Extracting text from PDF...' : 'Upload PDF & Auto-Extract'}</span>
                <input type="file" accept="application/pdf" onChange={handlePdfUpload} className="hidden" disabled={isExtractingPdf} />
              </label>
              <span className="text-[11px] text-slate-400">or paste plain text below:</span>
            </div>

            <textarea
              rows={8}
              placeholder="Paste official committee recommendations, facts, figures, and definitions..."
              value={newRefText}
              onChange={e => setNewRefText(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-mono text-slate-800 leading-relaxed focus:bg-white"
            />

            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-slate-400">
                {newRefText.length} characters
              </span>
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-5 py-2 rounded-xl shadow-xs cursor-pointer"
              >
                Save Reference to Library
              </button>
            </div>
          </form>

          {/* Reference List */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs divide-y divide-slate-100">
            <div className="p-4 bg-slate-50 text-xs font-bold text-slate-700 flex justify-between">
              <span>Reference Documents ({refs.length})</span>
              <span className="text-slate-400 font-mono">Max 12,000 chars retrieved per evaluation</span>
            </div>

            {refs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">No reference documents added yet.</div>
            ) : (
              refs.map(r => (
                <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50">
                  <div className="space-y-1 max-w-xl">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">{r.title}</span>
                      <span className="bg-indigo-50 text-indigo-700 text-[10px] font-mono px-2 py-0.5 rounded-full font-bold">
                        {r.kind}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{r.charCount} chars</span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-1">{r.extractedText}</p>
                    {r.topicTags && r.topicTags.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {r.topicTags.map((t, i) => (
                          <span key={i} className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-mono">
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleDeleteRef(r.id)}
                      className="text-rose-600 hover:bg-rose-50 p-2 rounded-lg"
                      title="Delete reference"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 5: TEST RUN SIMULATOR */}
      {subTab === 'test' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="space-y-0.5">
              <h4 className="font-bold text-sm text-slate-900 font-display">
                Admin Diagnostic Test Run Simulator
              </h4>
              <p className="text-xs text-slate-500">
                Execute a trial evaluation on any question and answer without deducting candidate monthly quotas.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Test Question Prompt</label>
                <input
                  type="text"
                  value={testQuestion}
                  onChange={e => setTestQuestion(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs text-slate-900 focus:bg-white"
                />
              </div>

              <div className="flex gap-2">
                <div className="w-1/2 space-y-1">
                  <label className="text-[11px] font-bold text-slate-700">Marks</label>
                  <select
                    value={testMarks}
                    onChange={e => setTestMarks(Number(e.target.value) as any)}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs text-slate-900"
                  >
                    <option value={15}>15 Marks (600w)</option>
                    <option value={10}>10 Marks (400w)</option>
                  </select>
                </div>
                <div className="w-1/2 space-y-1">
                  <label className="text-[11px] font-bold text-slate-700">Paper Tag</label>
                  <select
                    value={testTag}
                    onChange={e => setTestTag(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs text-slate-900"
                  >
                    <option value="FM">FM</option>
                    <option value="ESI">ESI</option>
                    <option value="English">English</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700">Sample Candidate Answer Script</label>
              <textarea
                rows={8}
                value={testAnswer}
                onChange={e => setTestAnswer(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-mono text-slate-800 leading-relaxed focus:bg-white"
              />
            </div>

            <button
              onClick={handleRunTest}
              disabled={testRunning}
              className={`text-xs font-bold px-6 py-2.5 rounded-xl text-white flex items-center gap-2 shadow-xs transition-all ${
                testRunning ? 'bg-slate-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 active:scale-95 cursor-pointer'
              }`}
            >
              {testRunning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-white" />}
              <span>{testRunning ? 'Executing Test Evaluation...' : 'Run Test Evaluation'}</span>
            </button>
          </div>

          {/* Test Results Inspector */}
          {testResult && (
            <div className="bg-white rounded-2xl p-6 border-2 border-indigo-600 shadow-md space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h4 className="font-bold text-sm text-slate-900">Test Run Results</h4>
                <div className="text-right">
                  <span className="text-xl font-bold font-display text-indigo-600">
                    {testResult.totalAwarded} / {testResult.maxMarks}
                  </span>
                  <span className="text-xs text-slate-400 ml-2">({testResult.gradeBand})</span>
                </div>
              </div>

              {/* Criteria Scores */}
              <div className="space-y-2">
                <h5 className="text-[11px] font-mono uppercase font-bold text-slate-500">Criteria Breakdown</h5>
                <div className="divide-y divide-slate-100 text-xs border border-slate-200 rounded-xl overflow-hidden">
                  {testResult.criteriaScores?.map((c: any) => (
                    <div key={c.criterionId} className="p-3 flex justify-between gap-4">
                      <div>
                        <span className="font-bold text-slate-900">{c.name}</span>
                        <p className="text-[11px] text-slate-500">{c.remarks}</p>
                      </div>
                      <span className="font-mono font-bold text-indigo-600 shrink-0">
                        {c.awardedMarks} / {c.maxMarks}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Overall Remarks */}
              <div className="bg-slate-50 p-4 rounded-xl text-xs text-slate-800 leading-relaxed">
                <span className="font-bold block text-slate-900 mb-1">Examiner Overall Remarks:</span>
                {testResult.overallRemarks}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 6: AUDIT LOGS & USAGE */}
      {subTab === 'logs' && (
        <div className="space-y-6">
          {/* Usage Telemetry Cards */}
          {usageStats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">Total Evals</span>
                <div className="text-2xl font-bold font-display text-slate-900">{usageStats.totalEvaluations}</div>
                <div className="text-[10px] text-emerald-600 font-bold">{usageStats.successfulCount} successful</div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">Est. Input Tokens</span>
                <div className="text-2xl font-bold font-display text-slate-900">{usageStats.estimatedInputTokens?.toLocaleString()}</div>
                <div className="text-[10px] text-slate-400 font-mono">~2.5k / eval</div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">Est. Output Tokens</span>
                <div className="text-2xl font-bold font-display text-slate-900">{usageStats.estimatedOutputTokens?.toLocaleString()}</div>
                <div className="text-[10px] text-slate-400 font-mono">~1.2k / eval</div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">Est. Total Cost</span>
                <div className="text-2xl font-bold font-display text-indigo-600">${usageStats.estimatedCostUSD}</div>
                <div className="text-[10px] text-slate-400 font-mono">Gemini 2.5 Flash</div>
              </div>
            </div>
          )}

          {/* Audit Logs Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="p-4 bg-slate-50 text-xs font-bold text-slate-700 border-b border-slate-200">
              Audit Event Trail ({logs.length})
            </div>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 font-mono uppercase text-[10px] text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="p-3">Timestamp</th>
                    <th className="p-3">Action</th>
                    <th className="p-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {logs.map(l => (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="p-3 text-slate-400 whitespace-nowrap">{new Date(l.timestamp).toLocaleString()}</td>
                      <td className="p-3">
                        <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-bold uppercase text-[9px]">
                          {l.action}
                        </span>
                      </td>
                      <td className="p-3 font-sans text-slate-700">{l.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 7: SETTINGS */}
      {subTab === 'settings' && config && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-6">
          <h4 className="font-bold text-sm text-slate-900 font-display">
            Engine &amp; Execution Settings
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Model Name</label>
              <input
                type="text"
                value={config.modelName}
                onChange={e => handleSaveConfig({ modelName: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-slate-900 font-mono"
              />
              <span className="text-[10px] text-slate-400">Default: gemini-2.5-flash</span>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Strictness Setting</label>
              <select
                value={config.strictness}
                onChange={e => handleSaveConfig({ strictness: e.target.value as any })}
                className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-slate-900"
              >
                <option value="lenient">Lenient (Encouraging, median ~60%)</option>
                <option value="standard">Standard (Authentic RBI Grade B, median ~50-55%)</option>
                <option value="strict">Strict (Penalizes omissions &amp; vague content, median ~45%)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Min Words to Evaluate</label>
              <input
                type="number"
                value={config.minWordsToEvaluate}
                onChange={e => handleSaveConfig({ minWordsToEvaluate: Number(e.target.value) || 50 })}
                className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-slate-900 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Max Words to Evaluate</label>
              <input
                type="number"
                value={config.maxWordsToEvaluate}
                onChange={e => handleSaveConfig({ maxWordsToEvaluate: Number(e.target.value) || 1200 })}
                className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-slate-900 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Max Evaluations Per User Per Day</label>
              <input
                type="number"
                value={config.maxEvaluationsPerUserPerDay}
                onChange={e => handleSaveConfig({ maxEvaluationsPerUserPerDay: Number(e.target.value) || 3 })}
                className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-slate-900 font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Allow Re-Evaluation on Same Attempt</label>
              <select
                value={config.allowReEvaluation ? 'yes' : 'no'}
                onChange={e => handleSaveConfig({ allowReEvaluation: e.target.value === 'yes' })}
                className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-slate-900"
              >
                <option value="no">No (One evaluation per attempt)</option>
                <option value="yes">Yes (Consumes additional quota unit)</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
