/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Clock, 
  Search, 
  RefreshCw, 
  Monitor, 
  Smartphone, 
  Tablet, 
  ChevronDown, 
  ChevronUp, 
  Filter, 
  ShieldCheck, 
  AlertCircle,
  Users,
  CheckCircle2,
  Calendar,
  Info,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { User } from '../types';
import { 
  AdminLoginActivityRecord, 
  LoginActivitySummary, 
  LoginActivityFilter, 
  LoginActivitySort 
} from '../types/loginActivity';
import { 
  fetchAdminLoginActivity, 
  formatISTDateTime, 
  formatRelativeTime, 
  getStatusChipStyle,
  TRACKING_START_DATE
} from '../services/loginActivityService';

interface AdminLoginActivityTabProps {
  currentUser: User;
}

const ITEMS_PER_PAGE = 25;

export default function AdminLoginActivityTab({ currentUser }: AdminLoginActivityTabProps) {
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [records, setRecords] = useState<AdminLoginActivityRecord[]>([]);
  const [summary, setSummary] = useState<LoginActivitySummary>({
    totalCandidates: 0,
    activeToday: 0,
    inactive3Plus: 0,
    inactive5Plus: 0,
    neverLoggedIn: 0
  });
  const [trackingStartDate, setTrackingStartDate] = useState<string>(TRACKING_START_DATE);

  // Filters & Controls
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterType, setFilterType] = useState<LoginActivityFilter>('all');
  const [includeAdmins, setIncludeAdmins] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<LoginActivitySort>('newest');
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Load activity records
  const loadData = async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const res = await fetchAdminLoginActivity(currentUser);
      setRecords(res.records);
      setSummary(res.summary);
      if (res.trackingStartDate) {
        setTrackingStartDate(res.trackingStartDate);
      }
    } catch (err) {
      console.error('Error loading login activity', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleRowExpansion = (userId: string) => {
    setExpandedRows(prev => ({
      ...prev,
      [userId]: !prev[userId]
    }));
  };

  // Filter & Sort Logic
  const filteredRecords = useMemo(() => {
    let result = records.filter(r => {
      // Admin filter
      if (!includeAdmins && r.role === 'ADMIN') return false;

      // Search filter (name, username, email)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesName = r.name?.toLowerCase().includes(query);
        const matchesUsername = r.username?.toLowerCase().includes(query);
        const matchesEmail = r.email?.toLowerCase().includes(query);
        if (!matchesName && !matchesUsername && !matchesEmail) {
          return false;
        }
      }

      // Quick status filter chips
      if (filterType === 'today') {
        return r.daysSinceLastLogin === 0;
      }
      if (filterType === '3days') {
        return r.daysSinceLastLogin !== null && r.daysSinceLastLogin >= 3;
      }
      if (filterType === '5days') {
        return r.daysSinceLastLogin !== null && r.daysSinceLastLogin >= 5;
      }
      if (filterType === 'never') {
        return r.daysSinceLastLogin === null;
      }

      return true;
    });

    // Sort logic
    result.sort((a, b) => {
      if (sortBy === 'newest') {
        if (!a.lastLoginAt && !b.lastLoginAt) return 0;
        if (!a.lastLoginAt) return 1;
        if (!b.lastLoginAt) return -1;
        return new Date(b.lastLoginAt).getTime() - new Date(a.lastLoginAt).getTime();
      }
      if (sortBy === 'oldest') {
        if (!a.lastLoginAt && !b.lastLoginAt) return 0;
        if (!a.lastLoginAt) return 1;
        if (!b.lastLoginAt) return -1;
        return new Date(a.lastLoginAt).getTime() - new Date(b.lastLoginAt).getTime();
      }
      if (sortBy === 'inactive_desc') {
        // Most inactive first: never logged in first, then highest days
        if (a.daysSinceLastLogin === null && b.daysSinceLastLogin === null) return 0;
        if (a.daysSinceLastLogin === null) return -1;
        if (b.daysSinceLastLogin === null) return 1;
        return b.daysSinceLastLogin - a.daysSinceLastLogin;
      }
      if (sortBy === 'name_asc') {
        return (a.name || a.username || '').localeCompare(b.name || b.username || '');
      }
      return 0;
    });

    return result;
  }, [records, searchQuery, filterType, includeAdmins, sortBy]);

  // Pagination
  const totalPages = Math.ceil(filteredRecords.length / ITEMS_PER_PAGE) || 1;
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredRecords.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredRecords, currentPage]);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  // Coarse device icon helper
  const renderDeviceBadge = (deviceLabel: string | null) => {
    if (!deviceLabel) {
      return (
        <span className="text-slate-600 text-xs italic">Unknown</span>
      );
    }

    const isMobile = deviceLabel.toLowerCase().includes('mobile');
    const isTablet = deviceLabel.toLowerCase().includes('tablet');

    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-100 border border-slate-200 text-slate-700 text-xs font-mono">
        {isMobile ? (
          <Smartphone className="w-3.5 h-3.5 text-slate-500" />
        ) : isTablet ? (
          <Tablet className="w-3.5 h-3.5 text-slate-500" />
        ) : (
          <Monitor className="w-3.5 h-3.5 text-slate-500" />
        )}
        <span>{deviceLabel}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Notice */}
      <div className="bg-slate-900 border-l-4 border-amber-400 p-4 rounded-r-lg shadow-xs text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5">
            <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
            <p className="text-xs text-slate-200">
              <span className="font-semibold text-white">Privacy-Safe Login Activity Audit:</span> Tracking began on{' '}
              <span className="text-amber-300 font-semibold">{trackingStartDate}</span>. Device info is approximate (Mobile/Tablet/Desktop + Browser family). No IP addresses or locations are collected or stored.
            </p>
          </div>
          <button
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-semibold border border-slate-700 transition-colors cursor-pointer shrink-0"
            title="Reload login activity data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-amber-400' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Candidates</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <span className="text-2xl font-black text-slate-900">{summary.totalCandidates}</span>
          <span className="text-[10px] text-slate-600 mt-1">Registered roster</span>
        </div>

        <div className="bg-emerald-50/60 border border-emerald-200 rounded-lg p-3.5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between text-emerald-700 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Active Today</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <span className="text-2xl font-black text-emerald-900">{summary.activeToday}</span>
          <span className="text-[10px] text-emerald-700 mt-1">Logged in today (IST)</span>
        </div>

        <div className="bg-amber-50/60 border border-amber-200 rounded-lg p-3.5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between text-amber-700 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Inactive 3+ Days</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <span className="text-2xl font-black text-amber-900">{summary.inactive3Plus}</span>
          <span className="text-[10px] text-amber-700 mt-1">Requires writing nudge</span>
        </div>

        <div className="bg-rose-50/60 border border-rose-200 rounded-lg p-3.5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between text-rose-700 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Inactive 5+ Days</span>
            <AlertCircle className="w-4 h-4 text-rose-600" />
          </div>
          <span className="text-2xl font-black text-rose-900">{summary.inactive5Plus}</span>
          <span className="text-[10px] text-rose-700 mt-1">Critical / At-risk accounts</span>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 shadow-xs flex flex-col col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Never Logged In</span>
            <Calendar className="w-4 h-4 text-slate-400" />
          </div>
          <span className="text-2xl font-black text-slate-700">{summary.neverLoggedIn}</span>
          <span className="text-[10px] text-slate-600 mt-1">Since tracking began</span>
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search candidate by name, username, or email..."
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-blue-600 focus:border-blue-600 outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            {/* Sort Selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-semibold">Sort:</span>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as LoginActivitySort)}
                className="border border-slate-300 rounded px-2.5 py-1.5 text-xs bg-white text-slate-800 font-medium focus:ring-1 focus:ring-blue-600 outline-none"
              >
                <option value="newest">Last Login (Newest First)</option>
                <option value="oldest">Last Login (Oldest First)</option>
                <option value="inactive_desc">Inactivity (Most Inactive First)</option>
                <option value="name_asc">Candidate Name (A–Z)</option>
              </select>
            </div>

            {/* Include Admins Toggle */}
            <label className="flex items-center gap-1.5 text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeAdmins}
                onChange={e => {
                  setIncludeAdmins(e.target.checked);
                  setCurrentPage(1);
                }}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="font-semibold">Include Admins</span>
            </label>
          </div>
        </div>

        {/* Quick Filter Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
          <span className="text-xs text-slate-500 font-semibold flex items-center gap-1 mr-1">
            <Filter className="w-3.5 h-3.5" /> Filter:
          </span>

          <button
            onClick={() => { setFilterType('all'); setCurrentPage(1); }}
            className={`px-3 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
              filterType === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Candidates ({summary.totalCandidates})
          </button>

          <button
            onClick={() => { setFilterType('today'); setCurrentPage(1); }}
            className={`px-3 py-1 rounded text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              filterType === 'today'
                ? 'bg-emerald-700 text-white'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            Today ({summary.activeToday})
          </button>

          <button
            onClick={() => { setFilterType('3days'); setCurrentPage(1); }}
            className={`px-3 py-1 rounded text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              filterType === '3days'
                ? 'bg-amber-600 text-white'
                : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            3+ Days Inactive ({summary.inactive3Plus})
          </button>

          <button
            onClick={() => { setFilterType('5days'); setCurrentPage(1); }}
            className={`px-3 py-1 rounded text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              filterType === '5days'
                ? 'bg-rose-700 text-white'
                : 'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
            5+ Days Inactive ({summary.inactive5Plus})
          </button>

          <button
            onClick={() => { setFilterType('never'); setCurrentPage(1); }}
            className={`px-3 py-1 rounded text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              filterType === 'never'
                ? 'bg-slate-700 text-white'
                : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-slate-400"></span>
            Never Logged In ({summary.neverLoggedIn})
          </button>
        </div>
      </div>

      {/* Table Content */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
            <p className="text-xs font-semibold">Loading candidate login records...</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-bold text-slate-700">No candidates match the selected filters</p>
            <p className="text-xs text-slate-600 mt-1">Try clearing the search query or changing filter chips.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Last Login (IST)</th>
                  <th className="py-3 px-4">Previous Login</th>
                  <th className="py-3 px-4 text-center">Total Logins</th>
                  <th className="py-3 px-4">Last Device</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedRecords.map(r => {
                  const statusChip = getStatusChipStyle(r.daysSinceLastLogin);
                  const isExpanded = !!expandedRows[r.userId];
                  const hasHistory = Array.isArray(r.recentLogins) && r.recentLogins.length > 0;

                  return (
                    <React.Fragment key={r.userId}>
                      <tr className={`hover:bg-slate-50/80 transition-colors ${isExpanded ? 'bg-blue-50/20' : ''}`}>
                        {/* Candidate Identity */}
                        <td className="py-3 px-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                              {r.name}
                              {r.role === 'ADMIN' && (
                                <span className="bg-slate-800 text-white text-[9px] font-mono px-1.5 py-0.2 rounded font-bold">
                                  ADMIN
                                </span>
                              )}
                              {!r.isActive && (
                                <span className="bg-rose-100 text-rose-800 text-[9px] font-mono px-1.5 py-0.2 rounded font-bold">
                                  SUSPENDED
                                </span>
                              )}
                            </span>
                            <span className="text-[11px] text-slate-500 font-mono">
                              @{r.username} {r.email && `· ${r.email}`}
                            </span>
                          </div>
                        </td>

                        {/* Status Chip */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${statusChip.badgeBg} ${statusChip.badgeBorder} ${statusChip.colorClass}`}
                          >
                            <span className={`w-2 h-2 rounded-full ${statusChip.dotColor}`}></span>
                            {statusChip.label}
                          </span>
                        </td>

                        {/* Last Login (IST) */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          {r.lastLoginAt ? (
                            <div className="flex flex-col">
                              <span className="font-semibold text-slate-900">
                                {formatISTDateTime(r.lastLoginAt)}
                              </span>
                              <span className="text-[10px] text-slate-600 font-medium">
                                {formatRelativeTime(r.lastLoginAt)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-600 italic">Never logged in</span>
                          )}
                        </td>

                        {/* Previous Login */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          {r.previousLoginAt ? (
                            <div className="flex flex-col">
                              <span className="text-slate-700">
                                {formatISTDateTime(r.previousLoginAt)}
                              </span>
                              <span className="text-[10px] text-slate-600">
                                {formatRelativeTime(r.previousLoginAt)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-600">—</span>
                          )}
                        </td>

                        {/* Total Logins Recorded */}
                        <td className="py-3 px-4 text-center">
                          <span className="inline-block px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono font-bold text-slate-800 text-xs">
                            {r.loginCount}
                          </span>
                        </td>

                        {/* Device Badge */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          {renderDeviceBadge(r.lastDevice)}
                        </td>

                        {/* Expand Toggle */}
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {hasHistory ? (
                            <button
                              onClick={() => toggleRowExpansion(r.userId)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold text-blue-700 hover:text-blue-900 hover:bg-blue-50 border border-transparent hover:border-blue-200 transition-colors cursor-pointer"
                            >
                              <span>{isExpanded ? 'Hide' : 'History'}</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-600 italic pr-2">No logs</span>
                          )}
                        </td>
                      </tr>

                      {/* Expanded History Row: Up to 5 most recent logins */}
                      {isExpanded && hasHistory && (
                        <tr className="bg-slate-50/70 border-b border-slate-200">
                          <td colSpan={7} className="p-4 pl-8">
                            <div className="bg-white border border-slate-200 rounded p-3 shadow-2xs max-w-2xl">
                              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                                <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                                  <Clock className="w-3.5 h-3.5 text-blue-600" />
                                  Recent Recorded Logins (Newest First)
                                </span>
                                <span className="text-[10px] text-slate-600 font-mono">
                                  Showing {r.recentLogins.length} of last 5 sessions
                                </span>
                              </div>
                              <ul className="space-y-1.5 text-xs">
                                {r.recentLogins.map((timestamp, idx) => (
                                  <li key={idx} className="flex items-center justify-between text-slate-700 font-mono py-0.5">
                                    <div className="flex items-center gap-2">
                                      <span className="w-4 h-4 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold flex items-center justify-center">
                                        {idx + 1}
                                      </span>
                                      <span>{formatISTDateTime(timestamp)} (IST)</span>
                                    </div>
                                    <span className="text-[10px] text-slate-600 font-sans">
                                      {formatRelativeTime(timestamp)}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {filteredRecords.length > ITEMS_PER_PAGE && (
          <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <span className="text-slate-600 font-medium">
              Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to{' '}
              {Math.min(currentPage * ITEMS_PER_PAGE, filteredRecords.length)} of {filteredRecords.length} candidates
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-3 py-1 rounded bg-white border border-slate-300 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Previous
              </button>

              <span className="text-slate-700 font-mono font-bold px-2">
                Page {currentPage} of {totalPages}
              </span>

              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-3 py-1 rounded bg-white border border-slate-300 text-slate-700 font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors flex items-center gap-1 cursor-pointer"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
