/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { AlertTriangle, Info, X, ShieldAlert } from 'lucide-react';
import { User, Role } from '../types';
import { SiteNoticeConfig } from '../types/siteNotice';
import { fetchSiteNotice, hasNoticeBeenDismissed, markNoticeDismissed } from '../services/siteNoticeService';

interface ImportantNoticePopupProps {
  currentUser: User | null;
}

export default function ImportantNoticePopup({ currentUser }: ImportantNoticePopupProps) {
  const [notice, setNotice] = useState<SiteNoticeConfig | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const primaryButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedElementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    // Strictly candidate-only check: Do not show to admins, pending, or inactive accounts
    if (!currentUser || currentUser.role !== Role.STUDENT || !currentUser.isActive || currentUser.status === 'pending') {
      return;
    }

    let isMounted = true;

    async function loadNotice() {
      try {
        const data = await fetchSiteNotice();
        if (!isMounted || !data) return;

        // Verify notice is enabled
        if (!data.enabled) return;

        // Check frequency dismissal
        if (hasNoticeBeenDismissed(data, currentUser!.id)) return;

        previouslyFocusedElementRef.current = document.activeElement as HTMLElement | null;
        setNotice(data);
        setIsOpen(true);
      } catch (err) {
        // Fail-safe: Any failure must silently do nothing and never block the user
        console.warn('ImportantNoticePopup: Error displaying notice', err);
      }
    }

    loadNotice();

    return () => {
      isMounted = false;
    };
  }, [currentUser]);

  // Focus trap & Escape key listener
  useEffect(() => {
    if (!isOpen) return;

    // Focus primary action button on open
    setTimeout(() => {
      primaryButtonRef.current?.focus();
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleDismiss();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleDismiss = () => {
    if (notice && currentUser) {
      markNoticeDismissed(notice, currentUser.id);
    }
    setIsOpen(false);

    // Restore focus to previous element for accessibility
    try {
      previouslyFocusedElementRef.current?.focus();
    } catch {}
  };

  if (!isOpen || !notice) return null;

  // Severity styling configuration
  const severityConfig = {
    red: {
      stripBg: 'bg-red-600',
      badgeBg: 'bg-red-100 text-red-800 border-red-200',
      icon: <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" aria-hidden="true" />,
      headerBorder: 'border-b-2 border-red-600',
      buttonBg: 'bg-red-600 hover:bg-red-700 active:bg-red-800 focus:ring-red-500 text-white',
      badgeText: 'MANDATORY REQUIREMENT',
      accentGlow: 'shadow-red-600/10'
    },
    amber: {
      stripBg: 'bg-amber-600',
      badgeBg: 'bg-amber-100 text-amber-900 border-amber-300',
      icon: <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />,
      headerBorder: 'border-b-2 border-amber-500',
      buttonBg: 'bg-amber-600 hover:bg-amber-700 active:bg-amber-800 focus:ring-amber-500 text-white',
      badgeText: 'IMPORTANT WARNING',
      accentGlow: 'shadow-amber-600/10'
    },
    blue: {
      stripBg: 'bg-blue-600',
      badgeBg: 'bg-blue-100 text-blue-900 border-blue-200',
      icon: <Info className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />,
      headerBorder: 'border-b-2 border-blue-600',
      buttonBg: 'bg-blue-700 hover:bg-blue-800 active:bg-blue-900 focus:ring-blue-500 text-white',
      badgeText: 'NOTICE',
      accentGlow: 'shadow-blue-600/10'
    }
  };

  const currentSeverity = severityConfig[notice.severity] || severityConfig.red;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="presentation"
      onClick={(e) => {
        // Close if backdrop clicked directly
        if (e.target === e.currentTarget) {
          handleDismiss();
        }
      }}
    >
      <div
        ref={modalRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="site-notice-modal-title"
        aria-describedby="site-notice-modal-body"
        className={`w-full max-w-[420px] bg-white rounded-xl shadow-2xl overflow-hidden border border-slate-200/90 text-left transition-all ${currentSeverity.accentGlow}`}
        style={{ maxWidth: '420px' }}
      >
        {/* Top Severity Accent Strip */}
        <div className={`h-1.5 w-full ${currentSeverity.stripBg}`} />

        {/* Modal Header */}
        <div className="p-4 sm:p-5 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              {currentSeverity.icon}
              <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-extrabold tracking-wider uppercase border ${currentSeverity.badgeBg}`}>
                {currentSeverity.badgeText}
              </span>
            </div>

            {/* Accessible 'X' Close Button with minimum 44px touch target */}
            <button
              type="button"
              onClick={handleDismiss}
              className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 p-2 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
              aria-label="Close important notice"
              title="Close notice"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <h3
            id="site-notice-modal-title"
            className="text-base sm:text-lg font-bold text-slate-900 mt-2 leading-snug"
          >
            {notice.title}
          </h3>
        </div>

        {/* Modal Body with preserved line breaks and strong contrast */}
        <div className="px-4 sm:px-5 py-2">
          <div
            id="site-notice-modal-body"
            className="whitespace-pre-line text-xs sm:text-sm text-slate-700 leading-relaxed font-sans bg-slate-50/80 p-3.5 rounded-lg border border-slate-200/70"
          >
            {notice.body}
          </div>
        </div>

        {/* Modal Footer with Primary Action Button */}
        <div className="p-4 sm:p-5 pt-3 bg-white flex flex-col sm:flex-row items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleDismiss}
            className="w-full sm:w-auto text-xs font-semibold text-slate-500 hover:text-slate-800 px-3 py-2 min-h-[44px] flex items-center justify-center transition-colors cursor-pointer"
          >
            Dismiss
          </button>
          <button
            ref={primaryButtonRef}
            type="button"
            onClick={handleDismiss}
            className={`w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-lg font-bold text-xs sm:text-sm shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 flex items-center justify-center cursor-pointer ${currentSeverity.buttonBg}`}
          >
            {notice.buttonText || 'I Understand'}
          </button>
        </div>
      </div>
    </div>
  );
}
