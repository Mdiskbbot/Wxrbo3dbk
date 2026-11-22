/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  BookOpen, 
  Plus, 
  Trash2, 
  Edit, 
  Search, 
  Filter, 
  Eye, 
  Download, 
  Upload, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  X, 
  Copy, 
  Check, 
  Layers, 
  FileText,
  RefreshCw,
  Sliders,
  ExternalLink
} from 'lucide-react';
import { PrecisPassage } from '../types';
import { PRECIS_CONFIG, INITIAL_PRESET_PASSAGES } from '../config/precisConfig';
import { countWords, calculatePrecisLimits } from '../utils/wordCounter';
import { deletePrecisPassageInFirestore } from '../utils/storage';

interface AdminPrecisPassagesTabProps {
  passages: PrecisPassage[];
  onSavePassages: (passages: PrecisPassage[]) => void;
}

export default function AdminPrecisPassagesTab({
  passages,
  onSavePassages
}: AdminPrecisPassagesTabProps) {
  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingPassage, setEditingPassage] = useState<PrecisPassage | null>(null);
  const [previewingPassage, setPreviewingPassage] = useState<PrecisPassage | null>(null);
  const [isBulkPasteOpen, setIsBulkPasteOpen] = useState(false);
  const [bulkPasteText, setBulkPasteText] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Form State for Add / Edit
  const [formTitle, setFormTitle] = useState('');
  const [formType, setFormType] = useState<PrecisPassage['type']>('Editorial');
  const [formTopic, setFormTopic] = useState<PrecisPassage['topic']>('Economy');
  const [formDifficulty, setFormDifficulty] = useState<PrecisPassage['difficulty']>('Medium');
  const [formSource, setFormSource] = useState('');
  const [formAuthor, setFormAuthor] = useState('');
  const [formText, setFormText] = useState('');
  const [isOverrideTarget, setIsOverrideTarget] = useState(false);
  const [overrideTargetWords, setOverrideTargetWords] = useState<number>(150);
  const [formKeyPoints, setFormKeyPoints] = useState('');
  const [formModelPrecis, setFormModelPrecis] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formStatus, setFormStatus] = useState<'Draft' | 'Published'>('Published');
  const [formIsFeatured, setFormIsFeatured] = useState(false);

  // Live word counter & limit computation in editor
  const liveWordCount = useMemo(() => countWords(formText), [formText]);
  const liveComputedLimits = useMemo(() => calculatePrecisLimits(liveWordCount), [liveWordCount]);

  const effectiveTarget = isOverrideTarget ? overrideTargetWords : liveComputedLimits.targetWords;
  const effectiveMin = Math.round(effectiveTarget * 0.9);
  const effectiveMax = Math.round(effectiveTarget * 1.1);

  // Open Editor for Creating
  const handleOpenAdd = () => {
    setEditingPassage(null);
    setFormTitle('');
    setFormType('Editorial');
    setFormTopic('Economy');
    setFormDifficulty('Medium');
    setFormSource('');
    setFormAuthor('');
    setFormText('');
    setIsOverrideTarget(false);
    setOverrideTargetWords(150);
    setFormKeyPoints('');
    setFormModelPrecis('');
    setFormTags('');
    setFormStatus('Published');
    setFormIsFeatured(false);
    setIsEditorOpen(true);
  };

  // Open Editor for Editing
  const handleOpenEdit = (p: PrecisPassage) => {
    setEditingPassage(p);
    setFormTitle(p.title);
    setFormType(p.type);
    setFormTopic(p.topic);
    setFormDifficulty(p.difficulty);
    setFormSource(p.source || '');
    setFormAuthor(p.author || '');
    setFormText(p.passageText);
    if (p.overridePrecisWords) {
      setIsOverrideTarget(true);
      setOverrideTargetWords(p.overridePrecisWords);
    } else {
      setIsOverrideTarget(false);
      setOverrideTargetWords(p.suggestedPrecisWords || 150);
    }
    setFormKeyPoints(p.keyPoints ? p.keyPoints.join('\n') : '');
    setFormModelPrecis(p.modelPrecis || '');
    setFormTags(p.tags ? p.tags.join(', ') : '');
    setFormStatus(p.status);
    setFormIsFeatured(!!p.isFeatured);
    setIsEditorOpen(true);
  };

  // Save Passage (Add or Update)
  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      alert('Please enter a passage title.');
      return;
    }
    if (liveWordCount < PRECIS_CONFIG.passageMinWords) {
      alert(`Passage must have at least ${PRECIS_CONFIG.passageMinWords} words. Current count: ${liveWordCount}`);
      return;
    }
    if (liveWordCount > PRECIS_CONFIG.passageMaxWords) {
      alert(`Passage cannot exceed ${PRECIS_CONFIG.passageMaxWords} words. Current count: ${liveWordCount}`);
      return;
    }

    const keyPointsArray = formKeyPoints
      .split('\n')
      .map(k => k.trim())
      .filter(k => k.length > 0);

    const tagsArray = formTags
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0);

    const newOrUpdated: PrecisPassage = {
      id: editingPassage ? editingPassage.id : `passage-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      title: formTitle.trim(),
      type: formType,
      topic: formTopic,
      difficulty: formDifficulty,
      source: formSource.trim() || undefined,
      author: formAuthor.trim() || undefined,
      passageText: formText.trim(),
      wordCount: liveWordCount,
      suggestedPrecisWords: effectiveTarget,
      overridePrecisWords: isOverrideTarget ? overrideTargetWords : undefined,
      precisMinWords: effectiveMin,
      precisMaxWords: effectiveMax,
      keyPoints: keyPointsArray.length > 0 ? keyPointsArray : undefined,
      modelPrecis: formModelPrecis.trim() || undefined,
      tags: tagsArray.length > 0 ? tagsArray : undefined,
      status: formStatus,
      isFeatured: formIsFeatured,
      createdAt: editingPassage ? editingPassage.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    let updatedList: PrecisPassage[];
    if (editingPassage) {
      updatedList = passages.map(p => p.id === editingPassage.id ? newOrUpdated : p);
      setStatusMessage('Passage updated successfully.');
    } else {
      updatedList = [newOrUpdated, ...passages];
      setStatusMessage('New passage added to library.');
    }

    onSavePassages(updatedList);
    setIsEditorOpen(false);
    setTimeout(() => setStatusMessage(null), 3000);
  };

  // Delete Passage
  const handleDelete = (p: PrecisPassage) => {
    if (window.confirm(`Delete "${p.title}" from the passage library? Note: Any existing candidate practice attempts will remain safe.`)) {
      const updated = passages.filter(item => item.id !== p.id);
      onSavePassages(updated);
      deletePrecisPassageInFirestore(p.id);
      setStatusMessage(`Deleted "${p.title}".`);
      setTimeout(() => setStatusMessage(null), 3000);
    }
  };

  // Toggle Published / Draft Status
  const handleToggleStatus = (p: PrecisPassage) => {
    const newStatus: 'Draft' | 'Published' = p.status === 'Published' ? 'Draft' : 'Published';
    const updated = passages.map(item => item.id === p.id ? { ...item, status: newStatus } : item);
    onSavePassages(updated);
    setStatusMessage(`Status updated to ${newStatus}.`);
    setTimeout(() => setStatusMessage(null), 2500);
  };

  // Quick Pre-seed 5 High-Yield Passages
  const handleQuickPreseed = () => {
    if (window.confirm('Restore or add the 5 official RBI Grade B editorial passages to the library?')) {
      const existingIds = new Set(passages.map(p => p.id));
      const newItems = INITIAL_PRESET_PASSAGES.filter(p => !existingIds.has(p.id));
      if (newItems.length === 0) {
        // Overwrite or update
        const merged = [...INITIAL_PRESET_PASSAGES, ...passages.filter(p => !p.id.startsWith('passage-'))];
        onSavePassages(merged);
        setStatusMessage('Refreshed 5 pre-seeded editorial passages.');
      } else {
        const merged = [...newItems, ...passages];
        onSavePassages(merged);
        setStatusMessage(`Added ${newItems.length} official passages.`);
      }
      setTimeout(() => setStatusMessage(null), 3000);
    }
  };

  // Bulk Paste Passages
  const handleExecuteBulkPaste = () => {
    if (!bulkPasteText.trim()) return;

    const rawBlocks = bulkPasteText.split(/---PASSAGE---|===PASSAGE===/i);
    const parsed: PrecisPassage[] = [];

    rawBlocks.forEach((block, idx) => {
      const cleanBlock = block.trim();
      if (!cleanBlock) return;

      const lines = cleanBlock.split('\n').map(l => l.trim()).filter(Boolean);
      if (lines.length < 2) return;

      const title = lines[0].replace(/^#+\s*/, '');
      const body = lines.slice(1).join('\n\n').trim();
      const words = countWords(body);

      if (words >= 100) {
        const limits = calculatePrecisLimits(words);
        parsed.push({
          id: `passage-bulk-${Date.now()}-${idx}`,
          title: title.slice(0, 100),
          type: 'Editorial',
          topic: 'Economy',
          difficulty: 'Medium',
          passageText: body,
          wordCount: words,
          suggestedPrecisWords: limits.targetWords,
          precisMinWords: limits.minAllowedWords,
          precisMaxWords: limits.maxAllowedWords,
          status: 'Published',
          createdAt: new Date().toISOString()
        });
      }
    });

    if (parsed.length === 0) {
      alert('Could not find valid passages. Separate passages using ---PASSAGE--- and provide a title on the first line.');
      return;
    }

    const updated = [...parsed, ...passages];
    onSavePassages(updated);
    setIsBulkPasteOpen(false);
    setBulkPasteText('');
    setStatusMessage(`Successfully imported ${parsed.length} passages.`);
    setTimeout(() => setStatusMessage(null), 3000);
  };

  // Export Library JSON
  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(passages, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `rbi_precis_passages_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import JSON File
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        if (Array.isArray(imported)) {
          const valid = imported.filter((item: any) => item.title && item.passageText);
          if (valid.length > 0) {
            const updated = [...valid, ...passages];
            onSavePassages(updated);
            setStatusMessage(`Imported ${valid.length} passages from JSON.`);
            setTimeout(() => setStatusMessage(null), 3000);
          } else {
            alert('No valid passages found in the imported JSON file.');
          }
        }
      } catch (err) {
        alert('Invalid JSON file format.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Filtered Passages
  const filteredPassages = useMemo(() => {
    return passages.filter(p => {
      const q = searchQuery.toLowerCase();
      const matchSearch = !q || 
        p.title.toLowerCase().includes(q) || 
        (p.source && p.source.toLowerCase().includes(q)) || 
        (p.author && p.author.toLowerCase().includes(q)) ||
        p.passageText.toLowerCase().includes(q);

      const matchTopic = topicFilter === 'all' || p.topic === topicFilter;
      const matchDifficulty = difficultyFilter === 'all' || p.difficulty === difficultyFilter;
      const matchStatus = statusFilter === 'all' || p.status === statusFilter;

      return matchSearch && matchTopic && matchDifficulty && matchStatus;
    });
  }, [passages, searchQuery, topicFilter, difficultyFilter, statusFilter]);

  return (
    <div className="space-y-6">
      {/* HEADER BAR */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-blue-100 text-blue-800 rounded-lg">
              <BookOpen className="w-5 h-5" />
            </span>
            <h2 className="text-lg font-bold text-slate-800">Précis Passages & Editorial Library</h2>
            <span className="bg-blue-50 text-blue-700 text-xs font-mono font-bold px-2 py-0.5 rounded-full border border-blue-200">
              {passages.length} Total
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Curate passages across Economy, Banking & Governance for RBI Grade B Phase II Paper II candidates.
          </p>
        </div>

        {/* TOP ACTIONS */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleQuickPreseed}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-amber-50 text-amber-900 border border-amber-300 rounded-md hover:bg-amber-100 transition-colors shadow-2xs"
            title="Seed 5 editorial passages curated for RBI descriptive prep"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            Pre-seed 5 Passages
          </button>

          <button
            onClick={() => setIsBulkPasteOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-50 text-slate-700 border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
          >
            <Layers className="w-3.5 h-3.5 text-slate-600" />
            Bulk Paste
          </button>

          <label className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-50 text-slate-700 border border-slate-300 rounded-md hover:bg-slate-100 transition-colors cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-slate-600" />
            Import JSON
            <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
          </label>

          <button
            onClick={handleExportJSON}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-50 text-slate-700 border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            Export
          </button>

          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#1e3a8a] text-white rounded-md hover:bg-blue-900 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Add Passage
          </button>
        </div>
      </div>

      {/* STATUS BANNER */}
      {statusMessage && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs px-4 py-2.5 rounded-lg flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* FILTER & SEARCH DOCK */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by title, keyword, source..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-md bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
          />
        </div>

        <div>
          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            className="w-full py-2 px-3 text-xs border border-slate-300 rounded-md bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600 font-medium"
          >
            <option value="all">All Topics</option>
            <option value="Economy">Economy</option>
            <option value="Banking & Finance">Banking & Finance</option>
            <option value="Society">Society</option>
            <option value="Environment">Environment</option>
            <option value="Technology">Technology</option>
            <option value="Governance">Governance</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div>
          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="w-full py-2 px-3 text-xs border border-slate-300 rounded-md bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600 font-medium"
          >
            <option value="all">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full py-2 px-3 text-xs border border-slate-300 rounded-md bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600 font-medium"
          >
            <option value="all">All Statuses</option>
            <option value="Published">Published Only</option>
            <option value="Draft">Draft Only</option>
          </select>
        </div>
      </div>

      {/* PASSAGES TABLE */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Passage & Title</th>
                <th className="py-3 px-3">Topic & Type</th>
                <th className="py-3 px-3">Difficulty</th>
                <th className="py-3 px-3">Words</th>
                <th className="py-3 px-3">Précis Band</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredPassages.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700">No passages match your filters.</p>
                    <p className="text-slate-400 text-[11px] mt-1">Try clearing your search query or pre-seed sample passages.</p>
                  </td>
                </tr>
              ) : (
                filteredPassages.map((p) => {
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 line-clamp-1 max-w-md">
                          {p.title}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                          {p.source ? `${p.source} • ` : ''}
                          {p.passageText.substring(0, 75)}...
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="font-semibold text-slate-700 block">{p.topic}</span>
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider">{p.type}</span>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          p.difficulty === 'Easy' 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : p.difficulty === 'Medium'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}>
                          {p.difficulty}
                        </span>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap font-mono font-semibold text-slate-800">
                        {p.wordCount} w
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap font-mono text-slate-600 text-[11px]">
                        <span className="font-bold text-blue-700">{p.suggestedPrecisWords} w</span>
                        <span className="text-slate-400 block text-[10px]">({p.precisMinWords}–{p.precisMaxWords})</span>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <button
                          onClick={() => handleToggleStatus(p)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                            p.status === 'Published'
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                          }`}
                          title="Click to toggle status"
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${p.status === 'Published' ? 'bg-emerald-600' : 'bg-slate-500'}`}></span>
                          {p.status}
                        </button>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setPreviewingPassage(p)}
                            className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded cursor-pointer transition-colors"
                            title="Preview Passage"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleOpenEdit(p)}
                            className="p-1.5 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded cursor-pointer transition-colors"
                            title="Edit Passage"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleDelete(p)}
                            className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer transition-colors"
                            title="Delete Passage"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT PASSAGE MODAL */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white border-2 border-slate-300 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-fadeIn">
            {/* MODAL HEADER */}
            <div className="bg-[#1e3a8a] text-white p-4 sm:px-6 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-5 h-5 text-sky-300" />
                <h3 className="font-bold text-base">
                  {editingPassage ? 'Edit Editorial Passage' : 'Add New Editorial Passage'}
                </h3>
              </div>
              <button
                onClick={() => setIsEditorOpen(false)}
                className="text-slate-300 hover:text-white p-1 rounded-md hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* MODAL BODY FORM */}
            <form onSubmit={handleSaveForm} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Passage Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Monetary Transmission and Liquidity Management in Indian Banking"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-md px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 font-semibold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Passage Type
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as any)}
                    className="w-full text-xs border border-slate-300 rounded-md px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                  >
                    <option value="Editorial">Editorial</option>
                    <option value="Essay">Essay</option>
                    <option value="Passage">Passage</option>
                    <option value="News Article">News Article</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Topic Category
                  </label>
                  <select
                    value={formTopic}
                    onChange={(e) => setFormTopic(e.target.value as any)}
                    className="w-full text-xs border border-slate-300 rounded-md px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                  >
                    <option value="Economy">Economy</option>
                    <option value="Banking & Finance">Banking & Finance</option>
                    <option value="Society">Society</option>
                    <option value="Environment">Environment</option>
                    <option value="Technology">Technology</option>
                    <option value="Governance">Governance</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Difficulty Level
                  </label>
                  <select
                    value={formDifficulty}
                    onChange={(e) => setFormDifficulty(e.target.value as any)}
                    className="w-full text-xs border border-slate-300 rounded-md px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Source / Publication (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. RBI Bulletin, Financial Express, Economic Times"
                    value={formSource}
                    onChange={(e) => setFormSource(e.target.value)}
                    className="w-full text-xs border border-slate-300 rounded-md px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Author / Department (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Department of Economic Policy & Research"
                    value={formAuthor}
                    onChange={(e) => setFormAuthor(e.target.value)}
                    className="w-full text-xs border border-slate-300 rounded-md px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
              </div>

              {/* PASSAGE TEXTAREA & LIVE WORD COUNTER */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Passage Text <span className="text-rose-500">*</span>
                  </label>
                  <span className={`text-xs font-mono font-bold ${
                    liveWordCount < PRECIS_CONFIG.passageMinWords 
                      ? 'text-amber-600' 
                      : liveWordCount > PRECIS_CONFIG.passageMaxWords 
                      ? 'text-rose-600' 
                      : 'text-emerald-700'
                  }`}>
                    {liveWordCount} / {PRECIS_CONFIG.passageMaxWords} words
                  </span>
                </div>
                <textarea
                  required
                  rows={8}
                  placeholder="Paste or write the full editorial passage here..."
                  value={formText}
                  onChange={(e) => setFormText(e.target.value)}
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-md p-3 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 leading-relaxed font-sans"
                />
              </div>

              {/* DYNAMIC LIMIT PREVIEW STRIP */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-900 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                    <span>Passage: <strong>{liveWordCount} words</strong></span>
                    <span>|</span>
                    <span>Computed Précis Target: <strong>{effectiveTarget} words</strong></span>
                    <span>|</span>
                    <span>Allowed Band (±10%): <strong>{effectiveMin} to {effectiveMax} words</strong></span>
                  </div>

                  <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 font-bold text-[11px]">
                    <input
                      type="checkbox"
                      checked={isOverrideTarget}
                      onChange={(e) => setIsOverrideTarget(e.target.checked)}
                      className="rounded text-blue-700"
                    />
                    Manual Target Override
                  </label>
                </div>

                {isOverrideTarget && (
                  <div className="flex items-center gap-2 pt-1 border-t border-blue-200">
                    <span className="text-xs font-semibold">Override Target Limit:</span>
                    <input
                      type="number"
                      min={60}
                      max={250}
                      value={overrideTargetWords}
                      onChange={(e) => setOverrideTargetWords(Number(e.target.value))}
                      className="w-24 px-2 py-1 text-xs bg-white border border-blue-300 rounded font-mono font-bold"
                    />
                    <span className="text-[11px] text-slate-500">
                      Resulting Band: {effectiveMin} to {effectiveMax} words
                    </span>
                  </div>
                )}
              </div>

              {/* KEY POINTS (OPTIONAL) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Key Points / Core Arguments (Optional, 1 per line)
                </label>
                <textarea
                  rows={3}
                  placeholder="Enter main ideas (useful for model answers & grading criteria)..."
                  value={formKeyPoints}
                  onChange={(e) => setFormKeyPoints(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-md p-2.5 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>

              {/* MODEL PRÉCIS (OPTIONAL) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Model Précis (Optional Exemplary Benchmark)
                </label>
                <textarea
                  rows={4}
                  placeholder="An exemplary 1/3 summary adhering to third-person and indirect speech..."
                  value={formModelPrecis}
                  onChange={(e) => setFormModelPrecis(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-md p-2.5 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>

              {/* TAGS & STATUS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Tags (Comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Monetary Policy, Inflation, RBI 2026"
                    value={formTags}
                    onChange={(e) => setFormTags(e.target.value)}
                    className="w-full text-xs border border-slate-300 rounded-md px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>

                <div className="flex items-center gap-6 pt-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Publication Status
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setFormStatus('Published')}
                        className={`px-3 py-1.5 text-xs font-bold rounded ${
                          formStatus === 'Published'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        Published
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormStatus('Draft')}
                        className={`px-3 py-1.5 text-xs font-bold rounded ${
                          formStatus === 'Draft'
                            ? 'bg-slate-700 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        Draft
                      </button>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer mt-4">
                    <input
                      type="checkbox"
                      checked={formIsFeatured}
                      onChange={(e) => setFormIsFeatured(e.target.checked)}
                      className="rounded text-blue-700"
                    />
                    <span className="text-xs font-bold text-slate-700">Feature in Library</span>
                  </label>
                </div>
              </div>

              {/* SUBMIT BUTTONS */}
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-[#1e3a8a] text-white hover:bg-blue-900 rounded-md shadow-xs cursor-pointer"
                >
                  {editingPassage ? 'Save Changes' : 'Publish Passage'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PREVIEW PASSAGE MODAL */}
      {previewingPassage && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white border-2 border-slate-300 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-fadeIn">
            <div className="bg-[#1e3a8a] text-white p-4 sm:px-6 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-5 h-5 text-sky-300" />
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-blue-800 text-sky-200 px-2 py-0.5 rounded">
                    {previewingPassage.topic} • {previewingPassage.type}
                  </span>
                  <h3 className="font-bold text-base mt-0.5">{previewingPassage.title}</h3>
                </div>
              </div>
              <button
                onClick={() => setPreviewingPassage(null)}
                className="text-slate-300 hover:text-white p-1 rounded-md hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs sm:text-sm">
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                <span>Passage Words: <strong>{previewingPassage.wordCount}</strong></span>
                <span>•</span>
                <span>Target Précis: <strong>{previewingPassage.suggestedPrecisWords} words</strong></span>
                <span>•</span>
                <span>Allowed Range: <strong>{previewingPassage.precisMinWords}–{previewingPassage.precisMaxWords} words</strong></span>
                <span>•</span>
                <span>Difficulty: <strong>{previewingPassage.difficulty}</strong></span>
              </div>

              <div>
                <h4 className="font-bold text-slate-700 uppercase tracking-wider text-xs mb-2">Passage Content</h4>
                <div className="bg-white border border-slate-200 rounded-lg p-4 font-serif text-slate-800 text-xs sm:text-sm leading-relaxed whitespace-pre-line select-text">
                  {previewingPassage.passageText}
                </div>
              </div>

              {previewingPassage.keyPoints && previewingPassage.keyPoints.length > 0 && (
                <div>
                  <h4 className="font-bold text-slate-700 uppercase tracking-wider text-xs mb-2">Key Core Points</h4>
                  <ul className="list-disc list-inside space-y-1 text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200">
                    {previewingPassage.keyPoints.map((kp, idx) => (
                      <li key={idx}>{kp}</li>
                    ))}
                  </ul>
                </div>
              )}

              {previewingPassage.modelPrecis && (
                <div>
                  <h4 className="font-bold text-slate-700 uppercase tracking-wider text-xs mb-2">Model Benchmark Précis</h4>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 font-serif text-blue-950 text-xs sm:text-sm leading-relaxed whitespace-pre-line">
                    {previewingPassage.modelPrecis}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setPreviewingPassage(null)}
                className="px-4 py-2 text-xs font-bold bg-[#1e3a8a] text-white rounded-md"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BULK PASTE MODAL */}
      {isBulkPasteOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white border-2 border-slate-300 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-fadeIn">
            <div className="bg-[#1e3a8a] text-white p-4 sm:px-6 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-sky-300" />
                <h3 className="font-bold text-base">Bulk Paste Multiple Passages</h3>
              </div>
              <button
                onClick={() => setIsBulkPasteOpen(false)}
                className="text-slate-300 hover:text-white p-1 rounded-md hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-3 overflow-y-auto">
              <p className="text-xs text-slate-600">
                Paste multiple passages separated by <code className="bg-slate-100 text-blue-700 px-1 py-0.5 rounded font-mono font-bold">---PASSAGE---</code>. 
                The first line of each section will be treated as the Title, followed by the passage text.
              </p>

              <textarea
                rows={10}
                placeholder="The Future of Indian Banking
Central Bank Digital Currencies represent a major step forward...

---PASSAGE---

Macro-prudential Policy and Climate Risk
Commercial banks are confronting significant transmission channels..."
                value={bulkPasteText}
                onChange={(e) => setBulkPasteText(e.target.value)}
                className="w-full text-xs font-mono border border-slate-300 rounded-md p-3 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 leading-relaxed"
              />
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2.5">
              <button
                onClick={() => setIsBulkPasteOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-md"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteBulkPaste}
                className="px-5 py-2 text-xs font-bold bg-[#1e3a8a] text-white hover:bg-blue-900 rounded-md shadow-xs"
              >
                Parse & Import Passages
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
