// RESPONSIBILITY: Own server-confirmed branch mutations with retry-safe Idempotency-Key (zero optimistic writes).
// DATA FLOW: API (create/update/status/close) -> useSuperadminBranchesOverviewMutations -> TanStack Query cache.
'use client';

import { useCallback, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { createIdempotencyKey } from '@/lib/api';
import { toast } from 'sonner';
import {
  createSuperadminBranchApi, updateSuperadminBranchApi,
  updateSuperadminBranchStatusApi,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/api/superadmin_branches_overview.api';
import { buildBranchCreatePayload } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_utils';
import { buildBranchUpdatePayload } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_mappers';
import type {
  SuperadminBranchRecord, BranchAuditLog, BranchOperatingStatus, SuperadminLibraryOption,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';

interface UseSuperadminBranchesOverviewMutationsParams {
  branches: SuperadminBranchRecord[];
  setBranchesCache: (updater: (prev: SuperadminBranchRecord[]) => SuperadminBranchRecord[]) => void;
  availableLibraries: SuperadminLibraryOption[];
  recordAudit: (log: Omit<BranchAuditLog, 'id' | 'timestamp'>) => void;
  onBranchQuotaChange?: () => void;
}

const UNSAFE_ERR_RE = /postgres|sql|syntax|stack|exception|at\s+\w+|econnrefused|timeout\s+of/i;
const safeDomainMsg = (v: unknown, fallback: string) =>
  typeof v === 'string' && v.trim() && v.trim().length <= 180 && !UNSAFE_ERR_RE.test(v) ? v.trim() : fallback;
const formatApiErr = (res: { error?: unknown; message?: unknown; statusCode?: unknown; errorCode?: unknown }, fallback: string) => {
  const base = safeDomainMsg(res.error ?? res.message, fallback);
  const tagParts = [typeof res.statusCode === 'number' ? String(res.statusCode) : '', typeof res.errorCode === 'string' && res.errorCode.trim() ? res.errorCode.trim() : ''].filter(Boolean);
  return tagParts.length > 0 ? `${base} (${tagParts.join(' · ')})` : base;
};

export function useSuperadminBranchesOverviewMutations({
  branches, setBranchesCache, availableLibraries, recordAudit, onBranchQuotaChange,
}: UseSuperadminBranchesOverviewMutationsParams) {
  const t = useTranslations('SUPERADMIN_BRANCHES.OVERVIEW');
  const intentKeysRef = useRef<Map<string, string>>(new Map());
  const inFlightSlotsRef = useRef<Set<string>>(new Set());
  const getKey = useCallback((slot: string) => intentKeysRef.current.get(slot) ?? (() => { const k = createIdempotencyKey(); intentKeysRef.current.set(slot, k); return k; })(), []);
  const clearKey = useCallback((slot: string) => { intentKeysRef.current.delete(slot); }, []);

  const createBranch = useCallback(async (data: Omit<SuperadminBranchRecord, 'id' | 'createdAt' | 'status'>): Promise<{ success: boolean; error?: string; code?: string }> => {
    const parentLib = availableLibraries.find((l) => l.id === data.libraryId);
    if (parentLib && parentLib.branchLimit !== null && parentLib.currentBranchCount >= parentLib.maxBranchesAllowed) {
      return { success: false, error: `Branch limit reached: Library "${parentLib.name}" already uses ${parentLib.currentBranchCount} of ${parentLib.maxBranchesAllowed} allowed branches. Please upgrade plan or request additional quota.` };
    }
    const normalizedCode = (data.code ?? '').trim().toUpperCase();
    if (normalizedCode && branches.some((b) => b.code.trim().toUpperCase() === normalizedCode)) {
      return { success: false, error: `Branch Code "${data.code}" already exists. Duplicate codes are forbidden.` };
    }
    const slot = `create:${normalizedCode || `${data.libraryId}:${data.name.trim().toLowerCase()}`}`;
    if (inFlightSlotsRef.current.has(slot)) return { success: false, error: 'Request already in progress' };
    inFlightSlotsRef.current.add(slot);
    try {
      const res = await createSuperadminBranchApi(buildBranchCreatePayload(data), getKey(slot));
      if (!res.success) {
        const errMsg = formatApiErr(res, t('TOAST_CREATE_ERROR'));
        toast.error(errMsg, { id: 'superadmin-branch-create-error' });
        return { success: false, error: errMsg };
      }
      clearKey(slot);
      const createdObj = res.data && typeof res.data === 'object' ? (res.data as { id?: string; code?: string; revision?: number }) : null;
      const createdId = createdObj?.id ? String(createdObj.id) : `br-${Date.now()}`;
      const serverCode = createdObj?.code ? String(createdObj.code) : normalizedCode;
      const confirmed: SuperadminBranchRecord = {
        ...data, id: createdId, code: serverCode, status: 'active',
        revision: typeof createdObj?.revision === 'number' ? createdObj.revision : 0,
        createdAt: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()), lastAuditAction: 'Branch Created (SuperAdmin)',
      };
      setBranchesCache((prev) => [confirmed, ...prev.filter((b) => b.id !== createdId)]);
      onBranchQuotaChange?.();
      recordAudit({ branchId: createdId, branchCode: confirmed.code, branchName: confirmed.name, action: 'CREATE', performedBy: 'SuperAdmin', details: `Created under tenant "${data.libraryName}" with capacity ${data.capacity}` });
      return { success: true, code: serverCode };
    } catch {
      const errMsg = t('TOAST_CREATE_ERROR');
      toast.error(errMsg, { id: 'superadmin-branch-create-error' });
      return { success: false, error: errMsg };
    } finally {
      inFlightSlotsRef.current.delete(slot);
    }
  }, [availableLibraries, branches, clearKey, getKey, onBranchQuotaChange, recordAudit, setBranchesCache, t]);

  const updateBranch = useCallback(async (id: string, updates: Partial<SuperadminBranchRecord>): Promise<{ success: boolean; error?: string }> => {
    const target = branches.find((b) => b.id === id);
    const payload = buildBranchUpdatePayload({
      ...updates,
      ...(typeof target?.revision === 'number' ? { expectedRevision: target.revision } : {}),
    });
    const slot = `update:${id}:${JSON.stringify(payload)}`;
    if (inFlightSlotsRef.current.has(slot)) return { success: false, error: 'Request already in progress' };
    inFlightSlotsRef.current.add(slot);
    try {
      const res = await updateSuperadminBranchApi(id, payload, getKey(slot));
      if (!res.success) {
        const msg = formatApiErr(res, t('TOAST_UPDATE_ERROR'));
        toast.error(msg, { id: `superadmin-branch-update-error:${id}` });
        return { success: false, error: msg };
      }
      clearKey(slot);
      const updatedObj = res.data && typeof res.data === 'object' ? (res.data as { revision?: number }) : null;
      const nextRev = typeof updatedObj?.revision === 'number' ? updatedObj.revision : (typeof target?.revision === 'number' ? target.revision + 1 : undefined);
      setBranchesCache((prev) => prev.map((b) => (b.id === id ? { ...b, ...updates, ...(nextRev !== undefined ? { revision: nextRev } : {}), lastAuditAction: 'Details Updated' } : b)));
      if (target) recordAudit({ branchId: target.id, branchCode: target.code, branchName: target.name, action: 'EDIT', performedBy: 'SuperAdmin', details: 'Address, contact or operational settings updated' });
      return { success: true };
    } catch {
      const msg = t('TOAST_UPDATE_ERROR'); toast.error(msg, { id: `superadmin-branch-update-error:${id}` }); return { success: false, error: msg };
    } finally {
      inFlightSlotsRef.current.delete(slot);
    }
  }, [branches, clearKey, getKey, recordAudit, setBranchesCache, t]);

  const updateStatus = useCallback(async (id: string, status: BranchOperatingStatus, action: BranchAuditLog['action'], details: string, reason?: string, isArchived?: boolean, extra?: { outstandingBooks?: number; memberDuesMinor?: number; forceOverride?: boolean }): Promise<{ success: boolean; error?: string }> => {
    const target = branches.find((b) => b.id === id);
    const slot = `status:${id}:${status}:${extra?.forceOverride ? 'override' : 'std'}:${reason ?? ''}`;
    try {
      const nextExtra = {
        ...(extra ?? {}),
        ...(typeof target?.revision === 'number' && status !== 'closed' ? { expectedRevision: target.revision } : {}),
      };
      const res = await updateSuperadminBranchStatusApi(id, status, reason, getKey(slot), nextExtra);
      if (!res.success) { const msg = formatApiErr(res, t('TOAST_STATUS_ERROR')); toast.error(msg, { id: `superadmin-branch-status-error:${id}` }); return { success: false, error: msg }; }
      clearKey(slot);
      const updatedRev = typeof target?.revision === 'number' ? target.revision + 1 : undefined;
      setBranchesCache((prev) => prev.map((b) => (b.id === id ? { ...b, status, ...(updatedRev !== undefined ? { revision: updatedRev } : {}), ...(isArchived !== undefined ? { isArchived } : {}), lastAuditAction: details } : b)));
      if (status === 'closed' || action === 'RESTORE') onBranchQuotaChange?.();
      if (target) recordAudit({ branchId: target.id, branchCode: target.code, branchName: target.name, action, performedBy: 'SuperAdmin', details, reason });
      return { success: true };
    } catch {
      const msg = t('TOAST_STATUS_ERROR'); toast.error(msg, { id: `superadmin-branch-status-error:${id}` }); return { success: false, error: msg };
    }
  }, [branches, clearKey, getKey, onBranchQuotaChange, recordAudit, setBranchesCache, t]);

  const activateBranch = useCallback((id: string) => updateStatus(id, 'active', 'ACTIVATE', 'Branch operational status set to Active'), [updateStatus]);
  const suspendBranch = useCallback((id: string, reason: string) => updateStatus(id, 'suspended', 'SUSPEND', 'Branch access blocked. Sibling branches unaffected.', reason), [updateStatus]);
  const deactivateBranch = useCallback((id: string) => updateStatus(id, 'deactivated', 'DEACTIVATE', 'Branch set to operationally inactive'), [updateStatus]);
  const restoreBranch = useCallback((id: string) => updateStatus(id, 'active', 'RESTORE', 'Archived branch restored to active status per policy', undefined, false), [updateStatus]);
  const closeBranch = useCallback(async (id: string, notes: string, forceSoftwareDecommission = false): Promise<{ success: boolean; error?: string }> => {
    const target = branches.find((b) => b.id === id);
    if (!target) return { success: false, error: 'Branch not found' };
    if (!forceSoftwareDecommission && target.memberDues > 0) return { success: false, error: `Cannot close branch! ₹${target.memberDues.toLocaleString('en-IN')} in member dues are pending settlement.` };
    const exactDuesMinor = typeof target.memberDuesMinor === 'string' && /^\d+$/.test(target.memberDuesMinor) ? Number(target.memberDuesMinor) : Math.round((target.memberDues ?? 0) * 100);
    const extra = { outstandingBooks: target.outstandingBooks ?? 0, memberDuesMinor: exactDuesMinor, ...(forceSoftwareDecommission ? { forceOverride: true } : {}) };
    return updateStatus(id, 'closed', 'CLOSE', forceSoftwareDecommission ? 'SuperAdmin software decommission & manager credentials revoked' : 'Soft-closed without hard deletion. Records archived.', notes, true, extra);
  }, [branches, updateStatus]);
  return { createBranch, updateBranch, activateBranch, suspendBranch, deactivateBranch, closeBranch, restoreBranch };
}
