/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import {
  AiEvalAccess,
  AiEvalConfig,
  AiEvalRef,
  AiEvaluation,
  AiEvalLog
} from '../types/aiEval';
import {
  getDefaultConfig,
  getCurrentISTPeriod,
  DEFAULT_ADMIN_INSTRUCTIONS
} from './aiEvalStorage';
import { runAiEvaluation, getRelevantReferences } from './aiEvalEngine';
import { GoogleGenAI } from '@google/genai';
import { countWords } from '../utils/wordCounter';

export interface AiEvalStorageDeps {
  readData: () => any;
  writeData: (data: any) => void;
  firestoreDb?: any;
  setDoc?: any;
  doc?: any;
  deleteDoc?: any;
  getDoc?: any;
  collection?: any;
  getDocs?: any;
  cleanForFirestore?: (obj: any) => any;
  requireAuth: (req: Request, res: Response, next: () => void) => void;
  requireAdmin: (req: Request, res: Response, next: () => void) => void;
}

export function createAiEvalRouter(deps: AiEvalStorageDeps): Router {
  const router = Router();
  const {
    readData,
    writeData,
    firestoreDb,
    setDoc,
    doc,
    deleteDoc,
    cleanForFirestore,
    requireAuth,
    requireAdmin
  } = deps;

  // Helper to persist document to Firestore if available
  const persistDoc = (collectionName: string, id: string, docData: any) => {
    if (firestoreDb && setDoc && doc && cleanForFirestore) {
      try {
        setDoc(doc(firestoreDb, collectionName, id), cleanForFirestore(docData), { merge: true }).catch((e: any) => {
          console.warn(`Firestore save error on ${collectionName}/${id}:`, e);
        });
      } catch (e) {
        console.warn(`Firestore save sync error on ${collectionName}/${id}:`, e);
      }
    }
  };

  const removeDoc = (collectionName: string, id: string) => {
    if (firestoreDb && deleteDoc && doc) {
      try {
        deleteDoc(doc(firestoreDb, collectionName, id)).catch((e: any) => {
          console.warn(`Firestore delete error on ${collectionName}/${id}:`, e);
        });
      } catch (e) {
        console.warn(`Firestore delete sync error on ${collectionName}/${id}:`, e);
      }
    }
  };

  // Helper to ensure collections exist in local memory/db.json
  const ensureAiEvalData = (data: any): boolean => {
    let dirty = false;
    if (!data.ai_eval_config) {
      data.ai_eval_config = getDefaultConfig();
      dirty = true;
    } else if (data.ai_eval_config.modelName && data.ai_eval_config.modelName.includes('2.5')) {
      data.ai_eval_config.modelName = 'gemini-3.8-flash';
      dirty = true;
    }
    if (!data.ai_eval_access || typeof data.ai_eval_access !== 'object') {
      data.ai_eval_access = {};
      dirty = true;
    }
    if (!Array.isArray(data.ai_eval_refs)) {
      data.ai_eval_refs = [];
      dirty = true;
    }
    if (!Array.isArray(data.ai_evaluations)) {
      data.ai_evaluations = [];
      dirty = true;
    }
    if (!Array.isArray(data.ai_eval_log)) {
      data.ai_eval_log = [];
      dirty = true;
    }
    return dirty;
  };

  // Helper to record audit log
  const recordLog = (
    action: AiEvalLog['action'],
    details: string,
    extra: { userId?: string; adminId?: string; attemptId?: string } = {}
  ) => {
    try {
      const data = readData();
      ensureAiEvalData(data);
      const logItem: AiEvalLog = {
        id: `log-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
        action,
        userId: extra.userId,
        adminId: extra.adminId,
        attemptId: extra.attemptId,
        details,
        timestamp: new Date().toISOString()
      };
      data.ai_eval_log.unshift(logItem);
      // Keep last 1000 logs
      if (data.ai_eval_log.length > 1000) {
        data.ai_eval_log = data.ai_eval_log.slice(0, 1000);
      }
      writeData(data);
      persistDoc('ai_eval_log', logItem.id, logItem);
    } catch (e) {
      console.warn('Failed to record AI Eval log:', e);
    }
  };

  // Helper to check user access and monthly quota reset
  const checkUserAccess = (data: any, userId: string): { allowed: boolean; accessRecord: AiEvalAccess } => {
    ensureAiEvalData(data);
    const config: AiEvalConfig = data.ai_eval_config;
    const currentPeriod = getCurrentISTPeriod();

    let access: AiEvalAccess = data.ai_eval_access[userId];
    let dirty = false;

    if (!access) {
      // Default: NOBODY has access unless admin toggled allowAllApprovedStudents
      const isAllowedByGlobal = Boolean(config.masterEnabled && config.allowAllApprovedStudents);
      access = {
        userId,
        allowed: isAllowedByGlobal,
        monthlyQuota: 5,
        usedThisPeriod: 0,
        periodStart: currentPeriod,
        grantedBy: isAllowedByGlobal ? 'system_auto_all' : 'none',
        grantedAt: new Date().toISOString()
      };
      data.ai_eval_access[userId] = access;
      dirty = true;
    }

    // Monthly reset check on 1st IST
    if (access.periodStart !== currentPeriod) {
      access.periodStart = currentPeriod;
      access.usedThisPeriod = 0;
      dirty = true;
    }

    // Check expiration date
    if (access.expiresAt) {
      const expTime = new Date(access.expiresAt).getTime();
      if (!isNaN(expTime) && Date.now() > expTime) {
        access.allowed = false;
        dirty = true;
      }
    }

    if (dirty) {
      writeData(data);
      persistDoc('ai_eval_access', userId, access);
    }

    const effectiveAllowed = Boolean(config.masterEnabled && (access.allowed || config.allowAllApprovedStudents));
    return { allowed: effectiveAllowed, accessRecord: access };
  };

  // =========================================================================
  // CANDIDATE ENDPOINTS
  // =========================================================================

  // GET /api/ai-eval/my-access
  router.get('/my-access', requireAuth, (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const data = readData();
      ensureAiEvalData(data);

      const config: AiEvalConfig = data.ai_eval_config;
      const { allowed, accessRecord } = checkUserAccess(data, user.id);

      const remaining = Math.max(0, accessRecord.monthlyQuota - accessRecord.usedThisPeriod);

      return res.json({
        masterEnabled: config.masterEnabled,
        allowed,
        monthlyQuota: accessRecord.monthlyQuota,
        usedThisPeriod: accessRecord.usedThisPeriod,
        remainingQuota: remaining,
        periodStart: accessRecord.periodStart,
        expiresAt: accessRecord.expiresAt,
        minWords: config.minWordsToEvaluate,
        maxWords: config.maxWordsToEvaluate,
        strictness: config.strictness
      });
    } catch (err: any) {
      console.error('Error fetching my-access:', err);
      return res.status(500).json({ error: 'Failed to retrieve AI evaluation access status' });
    }
  });

  // GET /api/ai-eval/my-attempts
  router.get('/my-attempts', requireAuth, (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const data = readData();
      ensureAiEvalData(data);

      const { allowed } = checkUserAccess(data, user.id);
      if (!allowed) {
        return res.status(403).json({ error: 'AI Evaluation is not enabled for your account.' });
      }

      // Read user's existing attempts without modifying them
      const userAttempts = (data.attempts || []).filter((a: any) => {
        return a.userId === user.id || a.studentName?.toLowerCase() === user.username?.toLowerCase();
      });

      // Map with existing evaluations
      const evalsMap = new Map<string, AiEvaluation>();
      (data.ai_evaluations || []).forEach((ev: AiEvaluation) => {
        if (ev.userId === user.id) {
          evalsMap.set(ev.attemptId, ev);
        }
      });

      const attemptsWithEval = userAttempts.map((a: any) => {
        const existingEval = evalsMap.get(a.id);
        const wc = a.wordCount !== undefined ? a.wordCount : countWords(a.answer || '');
        return {
          id: a.id,
          question: a.question,
          marks: a.marks,
          tag: a.tag || 'ESI',
          wordCount: wc,
          submittedAt: a.submittedAt,
          timeTakenSeconds: a.timeTakenSeconds,
          isPrecis: Boolean(a.isPrecis),
          evaluation: existingEval ? {
            id: existingEval.id,
            status: existingEval.status,
            scores: existingEval.scores,
            completedAt: existingEval.completedAt,
            errorCode: existingEval.errorCode
          } : null
        };
      });

      return res.json({ attempts: attemptsWithEval });
    } catch (err: any) {
      console.error('Error fetching my-attempts:', err);
      return res.status(500).json({ error: 'Failed to load candidate practice attempts' });
    }
  });

  // POST /api/ai-eval/evaluate
  router.post('/evaluate', requireAuth, async (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { attemptId } = req.body || {};

      if (!attemptId) {
        return res.status(400).json({ error: 'Missing attemptId for evaluation.' });
      }

      const data = readData();
      ensureAiEvalData(data);
      const config: AiEvalConfig = data.ai_eval_config;

      // 1. Access & Master Switch Check
      if (!config.masterEnabled) {
        return res.status(403).json({ error: 'AI Evaluation is currently paused by platform administrator.' });
      }

      const { allowed, accessRecord } = checkUserAccess(data, user.id);
      if (!allowed) {
        return res.status(403).json({ error: 'You do not have access to AI Evaluation. Please contact the administrator.' });
      }

      // 2. Quota Check
      if (accessRecord.usedThisPeriod >= accessRecord.monthlyQuota) {
        return res.status(403).json({
          error: `Monthly evaluation quota exhausted (${accessRecord.usedThisPeriod}/${accessRecord.monthlyQuota} used). Resets next month.`
        });
      }

      // 3. Daily Limit Check
      const todayIST = new Date().toISOString().split('T')[0];
      const todayEvals = (data.ai_evaluations || []).filter((e: AiEvaluation) => {
        return e.userId === user.id && e.createdAt?.startsWith(todayIST) && e.status === 'done';
      });
      if (todayEvals.length >= (config.maxEvaluationsPerUserPerDay || 3)) {
        return res.status(429).json({
          error: `Daily evaluation limit reached (maximum ${config.maxEvaluationsPerUserPerDay} evaluations per day).`
        });
      }

      // 4. Find Attempt
      const attempt = (data.attempts || []).find((a: any) => a.id === attemptId);
      if (!attempt) {
        return res.status(404).json({ error: 'Practice script not found.' });
      }

      // Ensure ownership (or admin testing)
      if (attempt.userId && attempt.userId !== user.id && user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Unauthorized: You can only evaluate your own practice scripts.' });
      }

      // 5. Existing Evaluation Check
      const existingEval = (data.ai_evaluations || []).find((e: AiEvaluation) => e.attemptId === attemptId && e.status === 'done');
      if (existingEval && !config.allowReEvaluation && user.role !== 'ADMIN') {
        return res.status(400).json({
          error: 'This attempt has already been evaluated. Re-evaluation is disabled.',
          evaluationId: existingEval.id
        });
      }

      // 6. Word count validation
      const answerText = attempt.answer || '';
      const wc = attempt.wordCount !== undefined ? attempt.wordCount : countWords(answerText);
      if (wc < (config.minWordsToEvaluate || 50)) {
        return res.status(400).json({
          error: `Answer is too short for comprehensive RBI evaluation (${wc} words). Minimum required is ${config.minWordsToEvaluate || 50} words.`
        });
      }
      if (wc > (config.maxWordsToEvaluate || 1200)) {
        return res.status(400).json({
          error: `Answer exceeds allowable length (${wc} words). Maximum evaluation limit is ${config.maxWordsToEvaluate || 1200} words.`
        });
      }

      // 7. Active Preset Resolution
      const activePreset = config.schemePresets.find(p => p.id === config.activeSchemePresetId) || config.schemePresets[0];

      // 8. Relevant Reference Retrieval (capped at 12k chars)
      const referencesText = getRelevantReferences(data.ai_eval_refs || [], attempt.tag || 'ESI', attempt.question);

      // 9. Create Queued Record
      const evalId = `eval-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
      const newEval: AiEvaluation = {
        id: evalId,
        userId: user.id,
        studentName: user.name || user.username,
        attemptId,
        question: attempt.question,
        marks: (attempt.marks === 15 ? 15 : 10),
        tag: attempt.tag || 'ESI',
        wordCount: wc,
        status: 'running',
        configSnapshot: {
          schemePresetId: activePreset.id,
          schemePresetName: activePreset.name,
          adminInstructionsVersion: config.adminInstructionsVersion,
          modelName: config.modelName,
          strictness: config.strictness
        },
        createdAt: new Date().toISOString()
      };

      data.ai_evaluations.push(newEval);
      writeData(data);
      persistDoc('ai_evaluations', evalId, newEval);
      recordLog('eval_started', `Started evaluation for user ${user.username} (Attempt ${attemptId})`, {
        userId: user.id,
        attemptId
      });

      // 10. Execute Evaluation Engine
      try {
        const result = await runAiEvaluation({
          config,
          preset: activePreset,
          question: attempt.question,
          marks: (attempt.marks === 15 ? 15 : 10),
          tag: attempt.tag || 'ESI',
          answer: answerText,
          wordCount: wc,
          referencesText
        });

        // SUCCESS: Finalize evaluation & Consume Quota
        newEval.status = 'done';
        newEval.resultJson = result;
        newEval.scores = {
          totalAwarded: result.totalAwarded,
          maxMarks: result.maxMarks,
          percentage: result.percentage,
          gradeBand: result.gradeBand
        };
        newEval.completedAt = new Date().toISOString();

        // Increment quota only on success
        accessRecord.usedThisPeriod = (accessRecord.usedThisPeriod || 0) + 1;
        data.ai_eval_access[user.id] = accessRecord;

        writeData(data);
        persistDoc('ai_evaluations', evalId, newEval);
        persistDoc('ai_eval_access', user.id, accessRecord);

        recordLog('eval_completed', `Completed evaluation ${evalId}: Score ${result.totalAwarded}/${result.maxMarks} (${result.gradeBand})`, {
          userId: user.id,
          attemptId
        });

        return res.json({
          success: true,
          evaluation: newEval,
          remainingQuota: Math.max(0, accessRecord.monthlyQuota - accessRecord.usedThisPeriod)
        });
      } catch (evalErr: any) {
        console.error('AI evaluation execution failure:', evalErr);
        // FAILED: Do NOT consume quota
        newEval.status = 'failed';
        newEval.errorCode = 'EVAL_MODEL_ERROR';
        newEval.errorMessage = evalErr.message || 'Evaluation processing error';
        newEval.completedAt = new Date().toISOString();

        writeData(data);
        persistDoc('ai_evaluations', evalId, newEval);

        recordLog('eval_failed', `Evaluation ${evalId} failed: ${evalErr.message}`, {
          userId: user.id,
          attemptId
        });

        return res.status(500).json({
          error: 'AI Evaluation encountered an error. Your quota was not deducted.',
          details: evalErr.message
        });
      }
    } catch (err: any) {
      console.error('Error in /evaluate endpoint:', err);
      return res.status(500).json({ error: 'Internal evaluation request error' });
    }
  });

  // GET /api/ai-eval/result/:evalId
  router.get('/result/:evalId', requireAuth, (req: Request, res: Response) => {
    try {
      const user = (req as any).user;
      const { evalId } = req.params;
      const data = readData();
      ensureAiEvalData(data);

      const evaluation = (data.ai_evaluations || []).find((e: AiEvaluation) => e.id === evalId);
      if (!evaluation) {
        return res.status(404).json({ error: 'Evaluation record not found.' });
      }

      // Restrict visibility to owner or admin
      if (evaluation.userId !== user.id && user.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Access forbidden: You cannot view evaluations of other candidates.' });
      }

      return res.json({ evaluation });
    } catch (err: any) {
      console.error('Error in /result endpoint:', err);
      return res.status(500).json({ error: 'Failed to retrieve evaluation result' });
    }
  });

  // =========================================================================
  // ADMIN ENDPOINTS
  // =========================================================================

  // GET /api/ai-eval/admin/access
  router.get('/admin/access', requireAdmin, (req: Request, res: Response) => {
    try {
      const data = readData();
      ensureAiEvalData(data);

      const users = data.users || [];
      const currentPeriod = getCurrentISTPeriod();

      const candidateList = users
        .filter((u: any) => u.role !== 'ADMIN')
        .map((u: any) => {
          let access: AiEvalAccess = data.ai_eval_access[u.id];
          if (!access) {
            access = {
              userId: u.id,
              allowed: Boolean(data.ai_eval_config.allowAllApprovedStudents),
              monthlyQuota: 5,
              usedThisPeriod: 0,
              periodStart: currentPeriod,
              grantedBy: 'none',
              grantedAt: u.createdAt || new Date().toISOString()
            };
          }
          const userAttemptsCount = (data.attempts || []).filter(
            (a: any) => a.userId === u.id || a.studentName?.toLowerCase() === u.username?.toLowerCase()
          ).length;

          const userEvalsCount = (data.ai_evaluations || []).filter((e: AiEvaluation) => e.userId === u.id && e.status === 'done').length;

          return {
            id: u.id,
            username: u.username,
            name: u.name,
            status: u.status,
            isActive: u.isActive,
            access,
            totalAttempts: userAttemptsCount,
            totalEvaluations: userEvalsCount
          };
        });

      return res.json({
        masterEnabled: data.ai_eval_config.masterEnabled,
        allowAllApprovedStudents: data.ai_eval_config.allowAllApprovedStudents,
        candidates: candidateList
      });
    } catch (err: any) {
      console.error('Error in /admin/access:', err);
      return res.status(500).json({ error: 'Failed to load candidate access list' });
    }
  });

  // POST /api/ai-eval/admin/access/toggle
  router.post('/admin/access/toggle', requireAdmin, (req: Request, res: Response) => {
    try {
      const adminUser = (req as any).user;
      const { userId, allowed } = req.body || {};
      if (!userId || typeof allowed !== 'boolean') {
        return res.status(400).json({ error: 'userId and boolean allowed flag are required.' });
      }

      const data = readData();
      ensureAiEvalData(data);
      const currentPeriod = getCurrentISTPeriod();

      let access: AiEvalAccess = data.ai_eval_access[userId] || {
        userId,
        allowed: false,
        monthlyQuota: 5,
        usedThisPeriod: 0,
        periodStart: currentPeriod,
        grantedBy: adminUser.username,
        grantedAt: new Date().toISOString()
      };

      access.allowed = allowed;
      access.grantedBy = adminUser.username;
      access.grantedAt = new Date().toISOString();

      data.ai_eval_access[userId] = access;
      writeData(data);
      persistDoc('ai_eval_access', userId, access);

      recordLog(allowed ? 'access_granted' : 'access_revoked', `Admin ${adminUser.username} set access=${allowed} for user ${userId}`, {
        adminId: adminUser.id,
        userId
      });

      return res.json({ success: true, access });
    } catch (err: any) {
      console.error('Error in /admin/access/toggle:', err);
      return res.status(500).json({ error: 'Failed to toggle candidate access' });
    }
  });

  // POST /api/ai-eval/admin/access/quota
  router.post('/admin/access/quota', requireAdmin, (req: Request, res: Response) => {
    try {
      const adminUser = (req as any).user;
      const { userId, monthlyQuota, expiresAt, note } = req.body || {};
      if (!userId) {
        return res.status(400).json({ error: 'userId is required.' });
      }

      const data = readData();
      ensureAiEvalData(data);
      const currentPeriod = getCurrentISTPeriod();

      let access: AiEvalAccess = data.ai_eval_access[userId] || {
        userId,
        allowed: false,
        monthlyQuota: 5,
        usedThisPeriod: 0,
        periodStart: currentPeriod,
        grantedBy: adminUser.username,
        grantedAt: new Date().toISOString()
      };

      if (typeof monthlyQuota === 'number' && monthlyQuota >= 0) {
        access.monthlyQuota = monthlyQuota;
      }
      if (expiresAt !== undefined) {
        access.expiresAt = expiresAt || undefined;
      }
      if (note !== undefined) {
        access.note = note || undefined;
      }

      data.ai_eval_access[userId] = access;
      writeData(data);
      persistDoc('ai_eval_access', userId, access);

      recordLog('access_granted', `Admin ${adminUser.username} updated quota=${access.monthlyQuota} for user ${userId}`, {
        adminId: adminUser.id,
        userId
      });

      return res.json({ success: true, access });
    } catch (err: any) {
      console.error('Error in /admin/access/quota:', err);
      return res.status(500).json({ error: 'Failed to update quota' });
    }
  });

  // POST /api/ai-eval/admin/access/bulk
  router.post('/admin/access/bulk', requireAdmin, (req: Request, res: Response) => {
    try {
      const adminUser = (req as any).user;
      const { userIds, action, quota } = req.body || {};

      if (!Array.isArray(userIds) || userIds.length === 0) {
        return res.status(400).json({ error: 'userIds array is required.' });
      }

      const data = readData();
      ensureAiEvalData(data);
      const currentPeriod = getCurrentISTPeriod();

      userIds.forEach((uid: string) => {
        let access: AiEvalAccess = data.ai_eval_access[uid] || {
          userId: uid,
          allowed: false,
          monthlyQuota: 5,
          usedThisPeriod: 0,
          periodStart: currentPeriod,
          grantedBy: adminUser.username,
          grantedAt: new Date().toISOString()
        };

        if (action === 'allow') {
          access.allowed = true;
          access.grantedBy = adminUser.username;
        } else if (action === 'revoke') {
          access.allowed = false;
        } else if (action === 'set_quota' && typeof quota === 'number') {
          access.monthlyQuota = quota;
        }

        data.ai_eval_access[uid] = access;
        persistDoc('ai_eval_access', uid, access);
      });

      writeData(data);
      recordLog('bulk_access_updated', `Admin ${adminUser.username} executed bulk action "${action}" on ${userIds.length} users.`, {
        adminId: adminUser.id
      });

      return res.json({ success: true, count: userIds.length });
    } catch (err: any) {
      console.error('Error in /admin/access/bulk:', err);
      return res.status(500).json({ error: 'Failed to process bulk access update' });
    }
  });

  // GET /api/ai-eval/admin/config
  router.get('/admin/config', requireAdmin, (req: Request, res: Response) => {
    try {
      const data = readData();
      ensureAiEvalData(data);
      return res.json({ config: data.ai_eval_config });
    } catch (err: any) {
      console.error('Error in /admin/config:', err);
      return res.status(500).json({ error: 'Failed to load configuration' });
    }
  });

  // POST /api/ai-eval/admin/config
  router.post('/admin/config', requireAdmin, (req: Request, res: Response) => {
    try {
      const adminUser = (req as any).user;
      const newConfig = req.body?.config || {};

      const data = readData();
      ensureAiEvalData(data);
      const currentConfig: AiEvalConfig = data.ai_eval_config;

      // Check if admin instructions changed to bump version
      let instructionsVersion = currentConfig.adminInstructionsVersion || 1;
      const history = currentConfig.instructionHistory || [];

      if (newConfig.adminInstructions && newConfig.adminInstructions !== currentConfig.adminInstructions) {
        instructionsVersion += 1;
        history.unshift({
          version: instructionsVersion,
          text: newConfig.adminInstructions,
          updatedAt: new Date().toISOString(),
          updatedBy: adminUser.username
        });
        // Keep last 10 versions
        if (history.length > 10) {
          history.splice(10);
        }
      }

      const mergedConfig: AiEvalConfig = {
        ...currentConfig,
        ...newConfig,
        adminInstructionsVersion: instructionsVersion,
        instructionHistory: history,
        updatedAt: new Date().toISOString(),
        updatedBy: adminUser.username
      };

      data.ai_eval_config = mergedConfig;
      writeData(data);
      persistDoc('ai_eval_config', 'default', mergedConfig);

      recordLog('config_updated', `Admin ${adminUser.username} updated AI evaluation settings (masterEnabled=${mergedConfig.masterEnabled}).`, {
        adminId: adminUser.id
      });

      return res.json({ success: true, config: mergedConfig });
    } catch (err: any) {
      console.error('Error in POST /admin/config:', err);
      return res.status(500).json({ error: 'Failed to save configuration' });
    }
  });

  // POST /api/ai-eval/admin/config/reset-instructions
  router.post('/admin/config/reset-instructions', requireAdmin, (req: Request, res: Response) => {
    try {
      const adminUser = (req as any).user;
      const data = readData();
      ensureAiEvalData(data);
      const currentConfig: AiEvalConfig = data.ai_eval_config;

      const nextVersion = (currentConfig.adminInstructionsVersion || 1) + 1;
      const history = currentConfig.instructionHistory || [];
      history.unshift({
        version: nextVersion,
        text: DEFAULT_ADMIN_INSTRUCTIONS,
        updatedAt: new Date().toISOString(),
        updatedBy: adminUser.username
      });

      currentConfig.adminInstructions = DEFAULT_ADMIN_INSTRUCTIONS;
      currentConfig.adminInstructionsVersion = nextVersion;
      currentConfig.instructionHistory = history.slice(0, 10);
      currentConfig.updatedAt = new Date().toISOString();
      currentConfig.updatedBy = adminUser.username;

      writeData(data);
      persistDoc('ai_eval_config', 'default', currentConfig);

      recordLog('config_updated', `Admin ${adminUser.username} reset AI evaluation instructions to standard RBI defaults.`, {
        adminId: adminUser.id
      });

      return res.json({ success: true, config: currentConfig });
    } catch (err: any) {
      console.error('Error resetting instructions:', err);
      return res.status(500).json({ error: 'Failed to reset instructions' });
    }
  });

  // GET /api/ai-eval/admin/refs
  router.get('/admin/refs', requireAdmin, (req: Request, res: Response) => {
    try {
      const data = readData();
      ensureAiEvalData(data);
      return res.json({ refs: data.ai_eval_refs || [] });
    } catch (err: any) {
      console.error('Error fetching refs:', err);
      return res.status(500).json({ error: 'Failed to load reference library' });
    }
  });

  // POST /api/ai-eval/admin/refs
  router.post('/admin/refs', requireAdmin, (req: Request, res: Response) => {
    try {
      const adminUser = (req as any).user;
      const { title, kind, paperTags, topicTags, extractedText, sourceFileName } = req.body || {};

      if (!title || !extractedText) {
        return res.status(400).json({ error: 'Title and reference text are required.' });
      }

      const data = readData();
      ensureAiEvalData(data);

      const newRef: AiEvalRef = {
        id: `ref-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        title: title.trim(),
        kind: kind || 'marking_framework',
        paperTags: Array.isArray(paperTags) ? paperTags : ['ESI', 'FM'],
        topicTags: Array.isArray(topicTags) ? topicTags : [],
        sourceFileName: sourceFileName || undefined,
        extractedText: extractedText.trim(),
        charCount: extractedText.trim().length,
        enabled: true,
        uploadedBy: adminUser.username,
        createdAt: new Date().toISOString()
      };

      data.ai_eval_refs.unshift(newRef);
      writeData(data);
      persistDoc('ai_eval_refs', newRef.id, newRef);

      recordLog('ref_added', `Admin ${adminUser.username} added reference "${newRef.title}" (${newRef.charCount} chars).`, {
        adminId: adminUser.id
      });

      return res.json({ success: true, ref: newRef });
    } catch (err: any) {
      console.error('Error adding ref:', err);
      return res.status(500).json({ error: 'Failed to save reference material' });
    }
  });

  // POST /api/ai-eval/admin/refs/extract-pdf
  router.post('/admin/refs/extract-pdf', requireAdmin, async (req: Request, res: Response) => {
    try {
      const { base64Data, fileName } = req.body || {};
      if (!base64Data) {
        return res.status(400).json({ error: 'base64Data of PDF is required.' });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: 'GEMINI_API_KEY is missing on server.' });
      }

      const ai = new GoogleGenAI({ apiKey });

      // Clean base64 header if present
      const cleanBase64 = base64Data.replace(/^data:application\/pdf;base64,/, '');

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: 'application/pdf',
                  data: cleanBase64
                }
              },
              {
                text: 'Extract the full text content, frameworks, statistics, and tables from this document verbatim. Return cleanly formatted plain markdown text suitable for reference retrieval.'
              }
            ]
          }
        ]
      });

      const extracted = response.text || '';
      return res.json({
        success: true,
        fileName: fileName || 'document.pdf',
        extractedText: extracted,
        charCount: extracted.length
      });
    } catch (err: any) {
      console.error('Error extracting PDF:', err);
      return res.status(500).json({ error: `PDF extraction error: ${err.message}` });
    }
  });

  // DELETE /api/ai-eval/admin/refs/:id
  router.delete('/admin/refs/:id', requireAdmin, (req: Request, res: Response) => {
    try {
      const adminUser = (req as any).user;
      const { id } = req.params;

      const data = readData();
      ensureAiEvalData(data);

      data.ai_eval_refs = (data.ai_eval_refs || []).filter((r: AiEvalRef) => r.id !== id);
      writeData(data);
      removeDoc('ai_eval_refs', id);

      recordLog('ref_deleted', `Admin ${adminUser.username} deleted reference ${id}.`, {
        adminId: adminUser.id
      });

      return res.json({ success: true });
    } catch (err: any) {
      console.error('Error deleting ref:', err);
      return res.status(500).json({ error: 'Failed to delete reference' });
    }
  });

  // POST /api/ai-eval/admin/refs/:id/toggle
  router.post('/admin/refs/:id/toggle', requireAdmin, (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const data = readData();
      ensureAiEvalData(data);

      const ref = (data.ai_eval_refs || []).find((r: AiEvalRef) => r.id === id);
      if (!ref) {
        return res.status(404).json({ error: 'Reference not found.' });
      }

      ref.enabled = !ref.enabled;
      writeData(data);
      persistDoc('ai_eval_refs', id, ref);

      return res.json({ success: true, enabled: ref.enabled });
    } catch (err: any) {
      console.error('Error toggling ref:', err);
      return res.status(500).json({ error: 'Failed to toggle reference status' });
    }
  });

  // POST /api/ai-eval/admin/test-run
  router.post('/admin/test-run', requireAdmin, async (req: Request, res: Response) => {
    try {
      const adminUser = (req as any).user;
      const { question, marks, tag, answer } = req.body || {};

      if (!question || !answer) {
        return res.status(400).json({ error: 'question and answer text are required for test run.' });
      }

      const data = readData();
      ensureAiEvalData(data);
      const config: AiEvalConfig = data.ai_eval_config;

      const activePreset = config.schemePresets.find(p => p.id === config.activeSchemePresetId) || config.schemePresets[0];
      const referencesText = getRelevantReferences(data.ai_eval_refs || [], tag || 'ESI', question);
      const wc = countWords(answer);

      const result = await runAiEvaluation({
        config,
        preset: activePreset,
        question,
        marks: (marks === 15 ? 15 : 10),
        tag: tag || 'ESI',
        answer,
        wordCount: wc,
        referencesText
      });

      recordLog('eval_completed', `Admin ${adminUser.username} executed a test run evaluation (Score ${result.totalAwarded}/${result.maxMarks})`, {
        adminId: adminUser.id
      });

      return res.json({ success: true, result });
    } catch (err: any) {
      console.error('Error in test run:', err);
      return res.status(500).json({ error: `Test run failed: ${err.message}` });
    }
  });

  // GET /api/ai-eval/admin/evaluations
  router.get('/admin/evaluations', requireAdmin, (req: Request, res: Response) => {
    try {
      const data = readData();
      ensureAiEvalData(data);
      const evals = [...(data.ai_evaluations || [])].reverse();
      return res.json({ evaluations: evals });
    } catch (err: any) {
      console.error('Error fetching admin evaluations:', err);
      return res.status(500).json({ error: 'Failed to load evaluations log' });
    }
  });

  // GET /api/ai-eval/admin/logs
  router.get('/admin/logs', requireAdmin, (req: Request, res: Response) => {
    try {
      const data = readData();
      ensureAiEvalData(data);
      return res.json({ logs: data.ai_eval_log || [] });
    } catch (err: any) {
      console.error('Error fetching admin logs:', err);
      return res.status(500).json({ error: 'Failed to load audit logs' });
    }
  });

  // GET /api/ai-eval/admin/usage
  router.get('/admin/usage', requireAdmin, (req: Request, res: Response) => {
    try {
      const data = readData();
      ensureAiEvalData(data);

      const evals: AiEvaluation[] = data.ai_evaluations || [];
      const successfulEvals = evals.filter(e => e.status === 'done');

      // Estimated average tokens: ~2,500 input + 1,200 output per evaluation
      const estimatedInputTokens = successfulEvals.length * 2500;
      const estimatedOutputTokens = successfulEvals.length * 1200;

      // Gemini 2.5 Flash pricing: ~$0.075 / 1M input, ~$0.30 / 1M output
      const estimatedCostUSD = (estimatedInputTokens / 1000000) * 0.075 + (estimatedOutputTokens / 1000000) * 0.30;

      // Group by date
      const byDate: Record<string, number> = {};
      successfulEvals.forEach(e => {
        const d = (e.completedAt || e.createdAt || '').slice(0, 10);
        if (d) byDate[d] = (byDate[d] || 0) + 1;
      });

      return res.json({
        totalEvaluations: evals.length,
        successfulCount: successfulEvals.length,
        failedCount: evals.length - successfulEvals.length,
        estimatedInputTokens,
        estimatedOutputTokens,
        estimatedCostUSD: Math.round(estimatedCostUSD * 100) / 100,
        activityByDate: byDate
      });
    } catch (err: any) {
      console.error('Error in /admin/usage:', err);
      return res.status(500).json({ error: 'Failed to calculate usage metrics' });
    }
  });

  return router;
}
