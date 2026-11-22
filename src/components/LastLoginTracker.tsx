/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef } from 'react';
import { User } from '../types';
import { sendLoginPing } from '../services/loginActivityService';

interface LastLoginTrackerProps {
  currentUser: User | null | undefined;
}

/**
 * Invisible tracking component mounted in the candidate user panel.
 * Runs once per browser session after candidate login.
 * Emits no DOM elements, introduces no layout shifts, and fails silently without user-visible side effects.
 */
export default function LastLoginTracker({ currentUser }: LastLoginTrackerProps) {
  const hasTriggeredRef = useRef(false);

  useEffect(() => {
    if (!currentUser || hasTriggeredRef.current) return;
    hasTriggeredRef.current = true;

    // Send single lightweight login ping
    sendLoginPing(currentUser).catch(() => {
      // Fail-safe: silently ignored
    });
  }, [currentUser]);

  return null;
}
