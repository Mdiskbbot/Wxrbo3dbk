/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  BellRing, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert, 
  Info, 
  RotateCcw, 
  Save, 
  Eye, 
  X,
  Clock,
  Sparkles
} from 'lucide-react';
import { User, Role } from '../types';
import { SiteNoticeConfig, NoticeSeverity, NoticeFrequency } from '../types/siteNotice';
import { fetchSiteNotice, saveSiteNotice, DEFAULT_SITE_NOTICE } from '../services/siteNoticeService';

interface AdminNoticeTabProps {
  currentUser: User;
}

export default function AdminNoticeTab({ currentUser }: AdminNoticeTabProps) {
  const [config, setConfig] = useState<SiteNoticeConfig>(DEFAULT_SITE_NOTICE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function init() {
      try {
        const remote = await fetchSiteNotice();
        if (isMounted && remote) {
          setConfig(remote);
        }
      } catch (e: any) {
        if (isMounted) {
          setErrorMessage('Failed to load notice configuration: ' + (e.message || String(e)));
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    init();
    return () => { isMounted = false; };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    const result = await saveSiteNotice(config, {
      username: currentUser.username,
      role: currentUser.role
    });

    setSaving(false);
    if (result.success) {
      setSuccessMessage('Notice Pop-up updated successfully! Active candidates will see the updated configuration.');
      setTimeout(() => setSuccessMessage(null), 5000);
    } else {
      setErrorMessage(result.error || 'Failed to save notice configuration.');
    }
  };

  const handleResetToDefault = () => {
    if (confirm('Reset notice title, body and settings to system defaults?')) {
      setConfig({
        ...DEFAULT_SITE_NOTICE,
        updatedAt: new Date().toISOString(),
        updatedBy: currentUser.username
      });
      setSuccessMessage('Restored default values in form. Click "Save Notice Configuration" to commit.');
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500 flex items-center justify-center gap-2">
        <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <span>Loading Notice Pop-up Configuration...</span>
      </div>
    );
  }

  // Preview styling helpers
  const severityColors = {
    red: {
      strip: 'bg-red-600',
      badge: 'bg-red-100 text-red-800 border-red-200',
      btn: 'bg-red-600 text-white',
      icon: <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" />,
      tag: 'MANDATORY REQUIREMENT'
    },
    amber: {
      strip: 'bg-amber-600',
      badge: 'bg-amber-100 text-amber-900 border-amber-300',
      btn: 'bg-amber-600 text-white',
      icon: <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />,
      tag: 'IMPORTANT WARNING'
    },
    blue: {
      strip: 'bg-blue-600',
      badge: 'bg-blue-100 text-blue-900 border-blue-200',
      btn: 'bg-blue-700 text-white',
      icon: <Info className="w-5 h-5 text-blue-600 shrink-0" />,
      tag: 'NOTICE'
    }
  };

  const previewStyle = severityColors[config.severity] || severityColors.red;
  const bodyCharCount = (config.body || '').length;

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <BellRing className="w-5 h-5 text-red-600" />
            Candidate Login Notice Pop-up Manager
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Configure the mandatory alert dialog that appears to candidates immediately upon accessing their user dashboard.
            Control display frequency, content, severity, and live activation status.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetToDefault}
          className="self-start sm:self-auto bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-3 py-1.5 rounded text-xs border border-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset to Defaults
        </button>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 p-3.5 rounded-lg text-xs font-semibold flex items-center gap-2 shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="bg-red-50 border border-red-300 text-red-900 p-3.5 rounded-lg text-xs font-semibold flex items-center gap-2 shadow-xs">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Main Grid: Form on Left, Live Preview on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Editor Form */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 shadow-xs">
          <form onSubmit={handleSave} className="space-y-4">
            {/* Enable Toggle */}
            <div className="flex items-center justify-between bg-slate-50 p-3.5 rounded-lg border border-slate-200">
              <div>
                <label htmlFor="notice-enabled-toggle" className="font-bold text-xs text-slate-900 block cursor-pointer">
                  Notice Status: {config.enabled ? 'ACTIVE & DISPLAYING' : 'DISABLED'}
                </label>
                <p className="text-[11px] text-slate-500">
                  {config.enabled 
                    ? 'Pop-up will appear to eligible candidates on the user panel.' 
                    : 'Pop-up is completely suppressed; no candidate will see it.'}
                </p>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  id="notice-enabled-toggle"
                  type="checkbox"
                  checked={config.enabled}
                  onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
              </label>
            </div>

            {/* Severity and Frequency in 2 cols */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Severity Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Alert Severity Style
                </label>
                <select
                  value={config.severity}
                  onChange={(e) => setConfig({ ...config, severity: e.target.value as NoticeSeverity })}
                  className="w-full bg-white border border-slate-300 rounded p-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-700"
                >
                  <option value="red">Red Alert (Urgent Requirement - Default)</option>
                  <option value="amber">Amber Warning (Important Notice)</option>
                  <option value="blue">Blue Informational (Standard Update)</option>
                </select>
                <p className="text-[10px] text-slate-500 mt-0.5">Controls banner color and theme accent</p>
              </div>

              {/* Frequency Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Display Frequency
                </label>
                <select
                  value={config.frequency}
                  onChange={(e) => setConfig({ ...config, frequency: e.target.value as NoticeFrequency })}
                  className="w-full bg-white border border-slate-300 rounded p-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-700"
                >
                  <option value="every_login">Every Login Session (Default)</option>
                  <option value="once_per_day">Once Per Day (Daily)</option>
                </select>
                <p className="text-[10px] text-slate-500 mt-0.5">When dismissed, when should it reappear</p>
              </div>
            </div>

            {/* Title Input */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">
                  Notice Title
                </label>
                <span className="text-[10px] text-slate-400 font-mono">
                  {config.title.length}/120
                </span>
              </div>
              <input
                type="text"
                maxLength={120}
                value={config.title}
                onChange={(e) => setConfig({ ...config, title: e.target.value })}
                placeholder="Notice headline..."
                className="w-full bg-white border border-slate-300 rounded p-2 text-xs text-slate-900 font-semibold focus:outline-none focus:ring-1 focus:ring-blue-700"
                required
              />
            </div>

            {/* Body Textarea */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">
                  Notice Message Body (Plain Text)
                </label>
                <span className={`text-[10px] font-mono ${bodyCharCount > 750 ? 'text-red-600 font-bold' : 'text-slate-400'}`}>
                  {bodyCharCount}/800
                </span>
              </div>
              <textarea
                rows={7}
                maxLength={800}
                value={config.body}
                onChange={(e) => setConfig({ ...config, body: e.target.value })}
                placeholder="Enter notice body text... Line breaks will be preserved."
                className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-1 focus:ring-blue-700 font-sans"
                required
              />
              <p className="text-[10px] text-slate-500 mt-0.5">
                Plain text only. Line breaks will be faithfully formatted on the candidate popup.
              </p>
            </div>

            {/* Button Label Input */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">
                  Action Button Label
                </label>
                <span className="text-[10px] text-slate-400 font-mono">
                  {(config.buttonText || '').length}/40
                </span>
              </div>
              <input
                type="text"
                maxLength={40}
                value={config.buttonText}
                onChange={(e) => setConfig({ ...config, buttonText: e.target.value })}
                placeholder="I Understand"
                className="w-full bg-white border border-slate-300 rounded p-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-700"
                required
              />
            </div>

            {/* Save Button */}
            <div className="pt-2 flex items-center justify-between border-t border-slate-100">
              <span className="text-[10px] text-slate-400">
                Last updated: {config.updatedAt ? new Date(config.updatedAt).toLocaleString() : 'Never'} ({config.updatedBy || 'System'})
              </span>

              <button
                type="submit"
                disabled={saving}
                className="bg-blue-800 hover:bg-blue-900 text-white font-bold px-5 py-2.5 rounded text-xs flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Notice Configuration</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Live Preview Column */}
        <div className="lg:col-span-5 bg-slate-900/90 rounded-lg p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-700/80 mb-4">
              <h3 className="text-xs font-bold text-slate-200 flex items-center gap-1.5 uppercase tracking-wider">
                <Eye className="w-3.5 h-3.5 text-blue-400" /> Live Candidate Preview
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                {config.enabled ? 'ACTIVE' : 'INACTIVE'}
              </span>
            </div>

            {/* Simulated Dialog */}
            <div className="w-full max-w-[420px] mx-auto bg-white rounded-xl shadow-2xl overflow-hidden border border-slate-200 text-left my-2">
              {/* Severity Strip */}
              <div className={`h-1.5 w-full ${previewStyle.strip}`} />

              {/* Header */}
              <div className="p-4 pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {previewStyle.icon}
                    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider border ${previewStyle.badge}`}>
                      {previewStyle.tag}
                    </span>
                  </div>
                  <div className="w-6 h-6 flex items-center justify-center text-slate-400 rounded-full">
                    <X className="w-4 h-4" />
                  </div>
                </div>

                <h4 className="text-sm font-bold text-slate-900 mt-2 leading-snug">
                  {config.title || 'Untitled Notice'}
                </h4>
              </div>

              {/* Body */}
              <div className="px-4 py-2">
                <div className="whitespace-pre-line text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200/70 max-h-56 overflow-y-auto">
                  {config.body || 'Notice message body preview...'}
                </div>
              </div>

              {/* Footer */}
              <div className="p-4 pt-2 flex items-center justify-end gap-2 bg-white">
                <span className="text-[11px] text-slate-400 px-2 py-1">Dismiss</span>
                <button
                  type="button"
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold shadow-xs ${previewStyle.btn}`}
                >
                  {config.buttonText || 'I Understand'}
                </button>
              </div>
            </div>
          </div>

          <p className="text-[10px] text-slate-400 mt-4 text-center">
            Exact render preview. Candidate view includes accessible focus-trapping, Esc key listener, and touch targets.
          </p>
        </div>
      </div>
    </div>
  );
}
