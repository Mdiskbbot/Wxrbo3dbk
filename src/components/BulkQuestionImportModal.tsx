/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useId } from 'react';
import { 
  X, 
  Upload, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Trash2, 
  Sparkles, 
  Download, 
  HelpCircle,
  Copy,
  Layers,
  Check
} from 'lucide-react';
import { PresetQuestion } from '../types';

interface BulkQuestionImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingQuestions: PresetQuestion[];
  onImport: (newQuestions: PresetQuestion[]) => void;
}

interface ParsedQuestionItem {
  id: string;
  question: string;
  tag: string;
  marks: 10 | 15;
  isDuplicate: boolean;
}

const AVAILABLE_TAGS = ['ESI', 'FM', 'English', 'Essay', 'General'] as const;

export default function BulkQuestionImportModal({
  isOpen,
  onClose,
  existingQuestions,
  onImport
}: BulkQuestionImportModalProps) {
  const [rawInput, setRawInput] = useState('');
  const [defaultTag, setDefaultTag] = useState<string>('ESI');
  const [defaultMarks, setDefaultMarks] = useState<10 | 15>(15);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [parsedItems, setParsedItems] = useState<ParsedQuestionItem[]>([]);
  const [hasParsed, setHasParsed] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [copiedFormat, setCopiedFormat] = useState<string | null>(null);
  const fileInputId = useId();

  if (!isOpen) return null;

  // Normalizes tag string into recognized tag
  const normalizeTag = (rawTag?: string): string => {
    if (!rawTag) return defaultTag;
    const clean = rawTag.trim().toLowerCase();
    if (clean.includes('esi') || clean.includes('econ') || clean.includes('social')) return 'ESI';
    if (clean.includes('fm') || clean.includes('fin') || clean.includes('mgmt') || clean.includes('manage')) return 'FM';
    if (clean.includes('eng') || clean.includes('precis') || clean.includes('comprehension')) return 'English';
    if (clean.includes('essay')) return 'Essay';
    if (clean.includes('gen')) return 'General';
    return defaultTag;
  };

  // Normalizes marks into 10 | 15
  const normalizeMarks = (rawMarks?: any): 10 | 15 => {
    if (rawMarks === 10 || rawMarks === '10' || rawMarks === '10M' || rawMarks === '10 Marks') return 10;
    if (rawMarks === 15 || rawMarks === '15' || rawMarks === '15M' || rawMarks === '15 Marks') return 15;
    const num = Number(rawMarks);
    if (num <= 12) return 10;
    return 15;
  };

  // Cleans leading numberings like "1. ", "Q1: ", "(a) ", etc.
  const cleanQuestionText = (text: string): string => {
    return text
      .trim()
      .replace(/^(?:Q(?:uestion)?\.?\s*\d+[\s:.-]*|\d+[\s.)-]+\s*|\([a-z0-9]+\)\s*)/i, '')
      .replace(/^["'`]|["'`]$/g, '')
      .trim();
  };

  // Smart Parser for JSON, CSV/TSV/Pipe, or Line-by-Line plain text
  const parseBulkContent = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) {
      setParsedItems([]);
      setHasParsed(false);
      return;
    }

    const existingNormalized = new Set(
      existingQuestions.map(q => q.question.trim().toLowerCase().replace(/[^a-z0-9]/g, ''))
    );

    const items: ParsedQuestionItem[] = [];

    // 1. Try parsing as JSON array
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const json = JSON.parse(trimmed);
        if (Array.isArray(json)) {
          json.forEach((item, index) => {
            const qText = typeof item === 'string' ? item : (item.question || item.text || item.prompt || '');
            const cleaned = cleanQuestionText(qText);
            if (cleaned.length >= 10) {
              const normKey = cleaned.toLowerCase().replace(/[^a-z0-9]/g, '');
              items.push({
                id: `bulk-temp-${Date.now()}-${index}`,
                question: cleaned,
                tag: normalizeTag(typeof item === 'object' ? item.tag : defaultTag),
                marks: normalizeMarks(typeof item === 'object' ? item.marks : defaultMarks),
                isDuplicate: existingNormalized.has(normKey)
              });
            }
          });
          setParsedItems(items);
          setHasParsed(true);
          return;
        }
      } catch {
        // Fall through to delimiter parser if JSON parsing fails
      }
    }

    // 2. Parse as delimited (Pipe '|' or CSV/TSV) or plain paragraphs
    const lines = trimmed.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
    
    // Check if it looks like a Pipe delimited format: Question | Tag | Marks
    const hasPipes = lines.some(l => l.includes('|'));
    
    // Check if it's CSV (has commas and not just within sentences)
    const hasCsvHeader = lines[0] && /^(question|prompt|text)\s*,\s*(tag|subject)\s*,\s*(marks|mark)/i.test(lines[0]);
    
    const startIndex = hasCsvHeader ? 1 : 0;

    for (let i = startIndex; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;

      let qText = '';
      let qTag = defaultTag;
      let qMarks = defaultMarks;

      if (hasPipes && line.includes('|')) {
        const parts = line.split('|').map(p => p.trim());
        qText = cleanQuestionText(parts[0] || '');
        if (parts[1]) qTag = normalizeTag(parts[1]);
        if (parts[2]) qMarks = normalizeMarks(parts[2]);
      } else if (hasCsvHeader || (line.includes(',') && !line.startsWith('"') && line.split(',').length >= 3 && line.split(',').length <= 4)) {
        // Simple comma split if 3 columns
        const parts = line.split(',').map(p => p.trim());
        qText = cleanQuestionText(parts[0] || '');
        if (parts[1]) qTag = normalizeTag(parts[1]);
        if (parts[2]) qMarks = normalizeMarks(parts[2]);
      } else {
        // Plain line or paragraph
        qText = cleanQuestionText(line);
      }

      if (qText && qText.length >= 10) {
        const normKey = qText.toLowerCase().replace(/[^a-z0-9]/g, '');
        items.push({
          id: `bulk-temp-${Date.now()}-${i}`,
          question: qText,
          tag: qTag,
          marks: qMarks,
          isDuplicate: existingNormalized.has(normKey)
        });
      }
    }

    setParsedItems(items);
    setHasParsed(true);
  };

  // Handle Textarea change
  const handleInputChange = (val: string) => {
    setRawInput(val);
    parseBulkContent(val);
  };

  // Handle File Upload (.txt, .csv, .json)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setRawInput(content);
        parseBulkContent(content);
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset file input
  };

  // Insert Quick Example Formats
  const loadExample = (type: 'json' | 'pipe' | 'numbered') => {
    let example = '';
    if (type === 'json') {
      example = JSON.stringify([
        {
          "question": "Examine the role of the Monetary Policy Committee (MPC) in controlling headline inflation while supporting growth.",
          "tag": "ESI",
          "marks": 15
        },
        {
          "question": "Discuss the Basel III regulatory framework with special reference to Capital Adequacy Ratio (CAR) and Liquidity Coverage Ratio (LCR).",
          "tag": "FM",
          "marks": 15
        },
        {
          "question": "Analyze the financial stability challenges posed by the rise of Non-Banking Financial Companies (NBFCs) in India.",
          "tag": "FM",
          "marks": 10
        }
      ], null, 2);
    } else if (type === 'pipe') {
      example = [
        "Critically evaluate the significance of Digital Public Infrastructure (DPI) in fostering financial inclusion in rural India. | ESI | 15",
        "Explain the concept of Corporate Governance in Public Sector Banks and suggest reforms recommended by the PJ Nayak Committee. | FM | 15",
        "Write a comprehensive note on the mechanism and objectives of Open Market Operations (OMO) conducted by the RBI. | FM | 10"
      ].join('\n');
    } else {
      example = [
        "1. Discuss the impact of geopolitical fragmentation on global supply chains and its implications for India's external sector.",
        "2. Evaluate the performance of the Insolvency and Bankruptcy Code (IBC) 2016 in resolving stressed commercial assets.",
        "3. What are Central Bank Digital Currencies (CBDCs)? Highlight the design considerations and policy trade-offs of the Digital Rupee (e₹)."
      ].join('\n');
    }
    setRawInput(example);
    parseBulkContent(example);
  };

  // Row update handlers
  const handleUpdateItemTag = (id: string, newTag: string) => {
    setParsedItems(prev => prev.map(item => item.id === id ? { ...item, tag: newTag } : item));
  };

  const handleUpdateItemMarks = (id: string, newMarks: 10 | 15) => {
    setParsedItems(prev => prev.map(item => item.id === id ? { ...item, marks: newMarks } : item));
  };

  const handleRemoveItem = (id: string) => {
    setParsedItems(prev => prev.filter(item => item.id !== id));
  };

  // Commit Import
  const handleCommitImport = () => {
    let candidatesToImport = parsedItems;
    if (skipDuplicates) {
      candidatesToImport = candidatesToImport.filter(item => !item.isDuplicate);
    }

    if (candidatesToImport.length === 0) {
      alert("No new questions to import. Please check your text or disable 'Skip duplicates'.");
      return;
    }

    setIsImporting(true);

    const now = Date.now();
    const formattedQuestions: PresetQuestion[] = candidatesToImport.map((item, index) => ({
      id: `pq-${now}-${index}`,
      question: item.question,
      tag: item.tag,
      marks: item.marks
    }));

    // Trigger parent import callback
    onImport(formattedQuestions);
    setIsImporting(false);
    onClose();
  };

  const importableCount = parsedItems.filter(item => !skipDuplicates || !item.isDuplicate).length;
  const duplicateCount = parsedItems.filter(item => item.isDuplicate).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div 
        className="bg-white rounded-3xl border border-slate-200/90 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 via-white to-indigo-50/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">Import Bulk Questions</h3>
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold font-mono uppercase">
                  Fast Import
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Paste JSON, CSV, Pipe-delimited, or plain text list to populate the RBI Question Bank
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs">
          
          {/* Quick Format Templates & File Upload */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-semibold text-slate-600 mr-1 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                Templates:
              </span>
              <button
                type="button"
                onClick={() => loadExample('pipe')}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-slate-700 hover:text-indigo-600 font-medium text-[11px] transition-all cursor-pointer shadow-2xs"
              >
                Pipe Delimited (Q | Tag | Marks)
              </button>
              <button
                type="button"
                onClick={() => loadExample('json')}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-slate-700 hover:text-indigo-600 font-medium text-[11px] transition-all cursor-pointer shadow-2xs"
              >
                JSON Array
              </button>
              <button
                type="button"
                onClick={() => loadExample('numbered')}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-slate-700 hover:text-indigo-600 font-medium text-[11px] transition-all cursor-pointer shadow-2xs"
              >
                Numbered List
              </button>
            </div>

            <div>
              <input
                id={fileInputId}
                type="file"
                accept=".txt,.csv,.json"
                onChange={handleFileUpload}
                className="hidden"
              />
              <label
                htmlFor={fileInputId}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-xs cursor-pointer shadow-2xs transition-all"
              >
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                Upload .CSV / .JSON / .TXT
              </label>
            </div>
          </div>

          {/* Paste Input Area */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                Paste Content Here
              </label>
              <div className="flex items-center gap-3">
                {rawInput && (
                  <button
                    type="button"
                    onClick={() => { setRawInput(''); setParsedItems([]); setHasParsed(false); }}
                    className="text-slate-400 hover:text-red-500 text-[11px] font-medium cursor-pointer"
                  >
                    Clear text
                  </button>
                )}
                <span className="text-[11px] text-slate-400 font-mono">
                  {rawInput.length} chars
                </span>
              </div>
            </div>

            <textarea
              value={rawInput}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder="Paste questions here... Example:
Discuss the impact of monetary policy rate hikes on sovereign bond yields. | FM | 15
Analyze the challenges of food inflation in India and RBI's response. | ESI | 15
Or paste plain numbered questions or JSON array..."
              className="w-full h-36 border border-slate-200 rounded-2xl p-3.5 font-mono text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-y leading-relaxed"
            />
          </div>

          {/* Defaults for Unspecified Items */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-indigo-50/50 border border-indigo-100/80">
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Default Tag (if missing)
              </label>
              <select
                value={defaultTag}
                onChange={(e) => {
                  setDefaultTag(e.target.value);
                  parseBulkContent(rawInput);
                }}
                className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer font-medium"
              >
                {AVAILABLE_TAGS.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Default Marks (if missing)
              </label>
              <select
                value={defaultMarks}
                onChange={(e) => {
                  const m = Number(e.target.value) as 10 | 15;
                  setDefaultMarks(m);
                  parseBulkContent(rawInput);
                }}
                className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer font-medium"
              >
                <option value={15}>15 Marks (Detailed - 600 words)</option>
                <option value={10}>10 Marks (Short - 400 words)</option>
              </select>
            </div>

            <div className="flex flex-col justify-end">
              <label className="flex items-center gap-2 cursor-pointer select-none py-1.5">
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(e) => setSkipDuplicates(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                />
                <span className="text-xs font-semibold text-slate-700">
                  Skip Duplicates ({duplicateCount})
                </span>
              </label>
            </div>
          </div>

          {/* Live Preview List */}
          {hasParsed && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Parsed Preview
                  </h4>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                    {importableCount} Ready to Import
                  </span>
                  {duplicateCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">
                      {duplicateCount} Existing Duplicates
                    </span>
                  )}
                </div>
                <span className="text-slate-400 text-[11px]">
                  You can edit tags or remove items below
                </span>
              </div>

              {parsedItems.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-slate-400">
                  <AlertCircle className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                  <p className="font-semibold text-slate-600">No questions detected yet</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Paste questions or pick one of the quick templates above
                  </p>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-2xl divide-y divide-slate-100 max-h-64 overflow-y-auto bg-white">
                  {parsedItems.map((item, index) => {
                    const willSkip = skipDuplicates && item.isDuplicate;
                    return (
                      <div 
                        key={item.id}
                        className={`p-3 flex items-start justify-between gap-3 transition-colors ${
                          willSkip ? 'bg-amber-50/40 opacity-60' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 flex-1 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-500 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {index + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-slate-800 font-medium leading-relaxed">
                              {item.question}
                            </p>
                            {item.isDuplicate && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-amber-700 font-semibold mt-1">
                                <AlertCircle className="w-3 h-3" />
                                Already in Question Bank {skipDuplicates && '(will be skipped)'}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Controls */}
                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={item.tag}
                            onChange={(e) => handleUpdateItemTag(item.id, e.target.value)}
                            disabled={willSkip}
                            className="bg-slate-100 hover:bg-slate-200 border-none rounded-lg px-2 py-1 text-[11px] font-bold text-slate-700 cursor-pointer disabled:opacity-50"
                          >
                            {AVAILABLE_TAGS.map(t => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>

                          <select
                            value={item.marks}
                            onChange={(e) => handleUpdateItemMarks(item.id, Number(e.target.value) as 10 | 15)}
                            disabled={willSkip}
                            className="bg-slate-100 hover:bg-slate-200 border-none rounded-lg px-2 py-1 text-[11px] font-mono font-bold text-slate-700 cursor-pointer disabled:opacity-50"
                          >
                            <option value={10}>10M</option>
                            <option value={15}>15M</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                            title="Remove from import"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            {importableCount > 0 ? (
              <span className="text-slate-700 font-medium">
                Ready to append <strong className="text-indigo-600 font-bold">{importableCount}</strong> new questions to existing bank ({existingQuestions.length} current).
              </span>
            ) : (
              <span>Paste or upload questions to activate import</span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-xs cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={importableCount === 0 || isImporting}
              onClick={handleCommitImport}
              className="flex-1 sm:flex-none px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-xs shadow-md shadow-indigo-500/20 cursor-pointer transition-all flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" />
              {isImporting ? 'Importing...' : `Import ${importableCount} Question${importableCount === 1 ? '' : 's'}`}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
