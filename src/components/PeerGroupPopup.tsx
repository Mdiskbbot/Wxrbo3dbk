/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { User, Role } from '../types';

// ============================================================================
// CONFIG CONSTANTS (Easy to edit)
// ============================================================================
export const ENABLED = true;
export const START_DATE = "2026-11-15";
export const END_DATE = "2026-12-09"; // Inclusive, Asia/Kolkata (25 days)
export const GROUP_URL = "https://t.me/+6N5g4FaEzH9hYzNl";
export const BUTTON_LABEL = "Join for Peer Evaluation";

const STORAGE_KEY_PREFIX = "peerGroupPopup_v1_";
const SETTLE_DELAY_MS = 1500;
const RETRY_DELAY_MS = 1000;
const MAX_DIALOG_RETRIES = 20;

interface StoredPeerPopupRecord {
  lastShownDate?: string;
  alreadyJoined?: boolean;
}

// In-memory fallback if localStorage is blocked or unavailable
const memoryFallbackStore = new Map<string, StoredPeerPopupRecord>();

/**
 * Returns today's date in Asia/Kolkata timezone formatted as YYYY-MM-DD.
 */
function getISTDateString(now: Date = new Date()): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    const parts = formatter.formatToParts(now);
    const year = parts.find(p => p.type === 'year')?.value;
    const month = parts.find(p => p.type === 'month')?.value;
    const day = parts.find(p => p.type === 'day')?.value;
    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fallback manual UTC+5:30 offset if Intl fails
  }
  const istMs = now.getTime() + (5.5 * 60 * 60 * 1000);
  return new Date(istMs).toISOString().slice(0, 10);
}

/**
 * Returns milliseconds remaining until the next IST midnight (+2 seconds buffer).
 */
function getMsUntilNextISTMidnight(now: Date = new Date()): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).formatToParts(now);

    const hourRaw = Number(parts.find(p => p.type === 'hour')?.value ?? 0);
    const hour = hourRaw === 24 ? 0 : hourRaw;
    const minute = Number(parts.find(p => p.type === 'minute')?.value ?? 0);
    const second = Number(parts.find(p => p.type === 'second')?.value ?? 0);

    const elapsedSecondsToday = hour * 3600 + minute * 60 + second;
    const remainingSeconds = Math.max(1, 86400 - elapsedSecondsToday);
    return remainingSeconds * 1000 + 2000;
  } catch {
    return 60 * 60 * 1000; // Fallback 1 hour
  }
}

function isDateWithinWindow(istDate: string): boolean {
  return istDate >= START_DATE && istDate <= END_DATE;
}

function readPopupRecord(userId: string): StoredPeerPopupRecord {
  const key = `${STORAGE_KEY_PREFIX}${userId}`;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          lastShownDate: typeof parsed.lastShownDate === 'string' ? parsed.lastShownDate : undefined,
          alreadyJoined: Boolean(parsed.alreadyJoined)
        };
      }
    }
  } catch {
    // Fall back to in-memory session map
  }
  return memoryFallbackStore.get(key) || {};
}

function writePopupRecord(userId: string, update: Partial<StoredPeerPopupRecord>): void {
  const key = `${STORAGE_KEY_PREFIX}${userId}`;
  const current = readPopupRecord(userId);
  const next: StoredPeerPopupRecord = {
    ...current,
    ...update
  };
  memoryFallbackStore.set(key, next);
  try {
    window.localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // Storage unavailable; memoryFallbackStore preserves session state
  }
}

/**
 * Checks whether another modal dialog or active test session overlay is currently open.
 */
function isAnotherDialogOrTestOpen(ownDialogEl: HTMLElement | null): boolean {
  try {
    // Check if an active exam or MCQ Test Series fullscreen overlay is mounted
    const orchestrator = document.getElementById('app-view-orchestrator');
    if (orchestrator) {
      const mcqOverlay = orchestrator.querySelector(':scope > div.fixed.inset-0.z-50');
      if (mcqOverlay) return true;
    }

    // Check for any open [role="dialog"] or [role="alertdialog"]
    const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"], [role="alertdialog"]');
    for (let i = 0; i < dialogs.length; i++) {
      const el = dialogs[i];
      if (ownDialogEl && (el === ownDialogEl || ownDialogEl.contains(el))) {
        continue;
      }
      const style = window.getComputedStyle(el);
      if (style.display !== 'none' && style.visibility !== 'hidden' && el.offsetParent !== null) {
        return true;
      }
      // Fixed positioned modals may have offsetParent === null in some browsers
      if (style.position === 'fixed' && style.display !== 'none' && style.visibility !== 'hidden') {
        return true;
      }
    }
  } catch {
    return false;
  }
  return false;
}

interface PeerGroupPopupProps {
  currentUser: User | null;
}

export default function PeerGroupPopup({ currentUser }: PeerGroupPopupProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const primaryActionRef = useRef<HTMLAnchorElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const retryTimerRef = useRef<number | null>(null);
  const midnightTimerRef = useRef<number | null>(null);
  const isOpenRef = useRef(false);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  const isEligibleCandidate = Boolean(
    ENABLED &&
    currentUser &&
    currentUser.id &&
    currentUser.role === Role.STUDENT &&
    currentUser.isActive === true &&
    currentUser.status !== 'pending' &&
    currentUser.status !== 'rejected' &&
    currentUser.status !== 'banned'
  );

  const clearPendingTimers = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const attemptShowPopup = useCallback((retryCount = 0) => {
    try {
      if (!isEligibleCandidate || !currentUser) return;
      if (isOpenRef.current) return;

      const todayIST = getISTDateString();
      if (!isDateWithinWindow(todayIST)) {
        return;
      }

      const record = readPopupRecord(currentUser.id);
      if (record.alreadyJoined) {
        return;
      }
      if (record.lastShownDate === todayIST) {
        return;
      }

      // Do not stack with other dialogs or active Test Series sessions
      if (isAnotherDialogOrTestOpen(dialogRef.current)) {
        if (retryCount < MAX_DIALOG_RETRIES) {
          retryTimerRef.current = window.setTimeout(() => {
            attemptShowPopup(retryCount + 1);
          }, RETRY_DELAY_MS);
        }
        // If still blocked after 20 retries, skip without recording so it can show later today
        return;
      }

      // Record today's IST date at the exact moment the pop-up appears
      writePopupRecord(currentUser.id, { lastShownDate: todayIST });
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setIsOpen(true);
    } catch {
      // Fail-safe: never disrupt the application
    }
  }, [currentUser, isEligibleCandidate]);

  const scheduleCheck = useCallback((delayMs = SETTLE_DELAY_MS) => {
    clearPendingTimers();
    settleTimerRef.current = window.setTimeout(() => {
      attemptShowPopup(0);
    }, delayMs);
  }, [attemptShowPopup, clearPendingTimers]);

  // Initial load check, visibility/focus listeners, Test Series return observer, and single IST midnight timer
  useEffect(() => {
    if (!isEligibleCandidate || !currentUser) {
      setIsOpen(false);
      return;
    }

    const todayIST = getISTDateString();
    if (todayIST > END_DATE) {
      return;
    }

    // 1. Check ~1.5s after user panel loads so page & ImportantNoticePopup settle first
    scheduleCheck(SETTLE_DELAY_MS);

    // 2. Check when tab becomes visible again or window regains focus
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        scheduleCheck(600);
      }
    };
    const handleWindowFocus = () => {
      scheduleCheck(600);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleWindowFocus);

    // 3. Observe #app-view-orchestrator so returning from an MCQ Test Series overlay triggers a check
    let observer: MutationObserver | null = null;
    try {
      const orchestrator = document.getElementById('app-view-orchestrator');
      if (orchestrator && typeof MutationObserver !== 'undefined') {
        observer = new MutationObserver(() => {
          if (!isAnotherDialogOrTestOpen(dialogRef.current)) {
            scheduleCheck(800);
          }
        });
        observer.observe(orchestrator, { childList: true });
      }
    } catch {}

    // 4. Single setTimeout scheduled for the next IST midnight (no polling, no intervals)
    const scheduleNextMidnight = () => {
      if (midnightTimerRef.current !== null) {
        window.clearTimeout(midnightTimerRef.current);
      }
      const msUntilMidnight = getMsUntilNextISTMidnight();
      midnightTimerRef.current = window.setTimeout(() => {
        scheduleCheck(1000);
        scheduleNextMidnight();
      }, msUntilMidnight);
    };
    scheduleNextMidnight();

    return () => {
      clearPendingTimers();
      if (midnightTimerRef.current !== null) {
        window.clearTimeout(midnightTimerRef.current);
        midnightTimerRef.current = null;
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleWindowFocus);
      if (observer) {
        observer.disconnect();
      }
    };
  }, [isEligibleCandidate, currentUser, scheduleCheck, clearPendingTimers]);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    try {
      previousFocusRef.current?.focus();
    } catch {}
  }, []);

  const handleAlreadyJoined = useCallback(() => {
    if (currentUser?.id) {
      writePopupRecord(currentUser.id, {
        lastShownDate: getISTDateString(),
        alreadyJoined: true
      });
    }
    handleClose();
  }, [currentUser, handleClose]);

  // Focus management, keyboard trap & Escape handler when open
  useEffect(() => {
    if (!isOpen) return;

    const focusTimer = window.setTimeout(() => {
      primaryActionRef.current?.focus();
    }, 40);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        handleClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !dialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleClose]);

  if (!isEligibleCandidate || !isOpen) {
    return null;
  }

  const todayCheck = getISTDateString();
  if (!isDateWithinWindow(todayCheck)) {
    return null;
  }

  return (
    <>
      <style>{`
        .pgp-backdrop {
          position: fixed;
          inset: 0;
          z-index: 60;
          background-color: rgba(15, 23, 42, 0.65);
          backdrop-filter: blur(3px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          overflow-y: auto;
          box-sizing: border-box;
          animation: pgpFadeIn 180ms ease-out;
        }
        .pgp-card {
          position: relative;
          width: 100%;
          max-width: 400px;
          background: #ffffff;
          border-radius: 20px;
          border: 1px solid #E6E0FF;
          box-shadow: 0 20px 40px -12px rgba(30, 27, 75, 0.28), 0 0 0 1px rgba(34, 158, 217, 0.08);
          padding: 24px 20px 18px;
          box-sizing: border-box;
          text-align: left;
          color: #1e293b;
          animation: pgpScaleIn 180ms cubic-bezier(0.16, 1, 0.3, 1);
        }
        @media (min-width: 420px) {
          .pgp-card {
            padding: 26px 24px 20px;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .pgp-backdrop,
          .pgp-card {
            animation: none !important;
            transition: none !important;
          }
        }
        @keyframes pgpFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes pgpScaleIn {
          from { opacity: 0; transform: scale(0.96) translateY(6px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .pgp-close-btn {
          position: absolute;
          top: 10px;
          right: 10px;
          min-width: 44px;
          min-height: 44px;
          border-radius: 9999px;
          border: none;
          background: transparent;
          color: #64748b;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background-color 150ms ease, color 150ms ease;
        }
        .pgp-close-btn:hover {
          background-color: #f1f5f9;
          color: #0f172a;
        }
        .pgp-close-btn:focus-visible {
          outline: 2px solid #229ED9;
          outline-offset: 2px;
        }
        .pgp-header-row {
          display: flex;
          align-items: center;
          gap: 12px;
          padding-right: 36px;
        }
        .pgp-icon-badge {
          width: 46px;
          height: 46px;
          border-radius: 14px;
          background: linear-gradient(135deg, #2AABEE 0%, #229ED9 100%);
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 6px 14px -3px rgba(34, 158, 217, 0.4);
        }
        .pgp-title {
          margin: 0;
          font-size: 1.125rem;
          line-height: 1.3;
          font-weight: 800;
          color: #1e293b;
        }
        .pgp-subtitle {
          margin: 2px 0 0;
          font-size: 0.78rem;
          line-height: 1.35;
          font-weight: 600;
          color: #229ED9;
        }
        .pgp-body {
          margin: 14px 0 0;
          padding: 12px 14px;
          background-color: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          font-size: 0.84rem;
          line-height: 1.55;
          color: #334155;
        }
        .pgp-actions {
          margin-top: 16px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .pgp-primary-btn {
          width: 100%;
          min-height: 46px;
          padding: 10px 16px;
          border-radius: 12px;
          background: linear-gradient(135deg, #2AABEE 0%, #229ED9 100%);
          color: #ffffff;
          font-size: 0.875rem;
          font-weight: 700;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          box-sizing: border-box;
          box-shadow: 0 4px 12px rgba(34, 158, 217, 0.3);
          cursor: pointer;
          transition: filter 150ms ease, transform 100ms ease;
        }
        .pgp-primary-btn:hover {
          filter: brightness(1.05);
        }
        .pgp-primary-btn:active {
          transform: scale(0.99);
        }
        .pgp-primary-btn:focus-visible {
          outline: 3px solid #0284c7;
          outline-offset: 2px;
        }
        .pgp-secondary-btn {
          width: 100%;
          min-height: 44px;
          padding: 8px 14px;
          border-radius: 12px;
          border: 1px solid #cbd5e1;
          background-color: #ffffff;
          color: #475569;
          font-size: 0.82rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background-color 150ms ease, color 150ms ease;
        }
        .pgp-secondary-btn:hover {
          background-color: #f8fafc;
          color: #0f172a;
        }
        .pgp-secondary-btn:focus-visible {
          outline: 2px solid #229ED9;
          outline-offset: 2px;
        }
        .pgp-already-row {
          margin-top: 4px;
          display: flex;
          justify-content: center;
        }
        .pgp-already-link {
          min-height: 44px;
          padding: 4px 12px;
          border: none;
          background: transparent;
          color: #64748b;
          font-size: 0.76rem;
          font-weight: 600;
          text-decoration: underline;
          text-underline-offset: 3px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          border-radius: 8px;
        }
        .pgp-already-link:hover {
          color: #0f172a;
        }
        .pgp-already-link:focus-visible {
          outline: 2px solid #229ED9;
          outline-offset: 2px;
        }
        .pgp-footer {
          margin: 8px 0 0;
          padding-top: 10px;
          border-top: 1px solid #f1f5f9;
          font-size: 0.7rem;
          line-height: 1.4;
          color: #94a3b8;
          text-align: center;
        }
      `}</style>

      <div
        className="pgp-backdrop"
        role="presentation"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            handleClose();
          }
        }}
      >
        <div
          id="pgp-dialog-card"
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="pgp-dialog-title"
          aria-describedby="pgp-dialog-description"
          className="pgp-card"
        >
          <button
            type="button"
            onClick={handleClose}
            className="pgp-close-btn"
            aria-label="Close peer group invitation"
            title="Close"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          <div className="pgp-header-row">
            <div className="pgp-icon-badge" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M21.4 3.6C21.8 3.4 22.2 3.8 22.1 4.3L18.7 19.6C18.5 20.3 17.7 20.6 17.1 20.2L12.6 16.9L10.2 19.2C9.9 19.5 9.4 19.3 9.3 18.9L8.4 13.8L3.4 12.1C2.8 11.9 2.8 11.1 3.4 10.8L21.4 3.6Z"
                  fill="currentColor"
                />
                <path
                  d="M8.4 13.8L18.2 6.8"
                  stroke="#229ED9"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div>
              <h2 id="pgp-dialog-title" className="pgp-title">
                Join the Peer Group
              </h2>
              <p className="pgp-subtitle">
                Structured preparation with fellow aspirants
              </p>
            </div>
          </div>

          <p id="pgp-dialog-description" className="pgp-body">
            Want to prepare in a structured way? Join our peer group for peer evaluation of your answers, daily writing accountability and focused discussion with serious RBI Grade B aspirants. Please follow the group rules and keep discussions respectful.
          </p>

          <div className="pgp-actions">
            <a
              ref={primaryActionRef}
              href={GROUP_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleClose}
              className="pgp-primary-btn"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M21.4 3.6C21.8 3.4 22.2 3.8 22.1 4.3L18.7 19.6C18.5 20.3 17.7 20.6 17.1 20.2L12.6 16.9L10.2 19.2C9.9 19.5 9.4 19.3 9.3 18.9L8.4 13.8L3.4 12.1C2.8 11.9 2.8 11.1 3.4 10.8L21.4 3.6Z"
                  fill="currentColor"
                />
              </svg>
              <span>{BUTTON_LABEL}</span>
            </a>

            <button
              type="button"
              onClick={handleClose}
              className="pgp-secondary-btn"
            >
              Maybe later
            </button>
          </div>

          <div className="pgp-already-row">
            <button
              type="button"
              onClick={handleAlreadyJoined}
              className="pgp-already-link"
            >
              I've already joined
            </button>
          </div>

          <p className="pgp-footer">
            Unofficial community group run by the platform admin.
          </p>
        </div>
      </div>
    </>
  );
}
