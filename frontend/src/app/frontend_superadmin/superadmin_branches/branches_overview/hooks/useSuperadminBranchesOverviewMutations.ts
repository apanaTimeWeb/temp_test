// RESPONSIBILITY: Own server-confirmed branch mutations with retry-safe Idempotency-Key (zero optimistic writes).
// DATA FLOW: API (create/update/status/close/transfer) -> useSuperadminBranchesOverviewMutations -> TanStack Query cache.
'use client';

import { useCallback, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { createIdempotencyKey } from '@/lib/api';
import { toast } from 'sonner';
import {
  createSuperadminBranchApi, updateSuperadminBranchApi,
  updateSuperadminBranchStatusApi, transferSuperadminBranchManagerApi,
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
}

const UNSAFE_ERR_RE = /postgres|sql|syntax|stack|exception|at\s+\w+|econnrefused|timeout\s+of/i;
const safeDomainMsg = (v: unknown, fallback: string) =>
  typeof v === 'string' && v.trim() && v.trim().length <= 180 && !UNSAFE_ERR_RE.test(v) ? v.trim() : fallback;

export function useSuperadminBranchesOverviewMutations({
  branches, setBranchesCache, availableLibraries, recordAudit,
}: UseSuperadminBranchesOverviewMutationsParams) {
  const t = useTranslations('SUPERADMIN_BRANCHES.OVERVIEW');
  const intentKeysRef = useRef<Map<string, string>>(new Map());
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
    try {
      const res = await createSuperadminBranchApi(buildBranchCreatePayload(data), getKey(slot));
      if (!res.success) {
        const errMsg = safeDomainMsg(res.error ?? res.message, t('TOAST_CREATE_ERROR'));
        toast.error(errMsg, { id: 'superadmin-branch-create-error' });
        return { success: false, error: errMsg };
      }
      clearKey(slot);
      const createdObj = res.data && typeof res.data === 'object' ? (res.data as { id?: string; code?: string }) : null;
      const createdId = createdObj?.id ? String(createdObj.id) : `br-${Date.now()}`;
      const serverCode = createdObj?.code ? String(createdObj.code) : normalizedCode;
      const confirmed: SuperadminBranchRecord = {
        ...data, id: createdId, code: serverCode, status: 'active',
        createdAt: new Date().toISOString().slice(0, 10), lastAuditAction: 'Branch Created (SuperAdmin)',
      };
      setBranchesCache((prev) => [confirmed, ...prev.filter((b) => b.id !== createdId)]);
      recordAudit({ branchId: createdId, branchCode: confirmed.code, branchName: confirmed.name, action: 'CREATE', performedBy: 'SuperAdmin', details: `Created under tenant "${data.libraryName}" with capacity ${data.capacity}` });
      return { success: true, code: serverCode };
    } catch {
      const errMsg = t('TOAST_CREATE_ERROR');
      toast.error(errMsg, { id: 'superadmin-branch-create-error' });
      return { success: false, error: errMsg };
    }
  }, [availableLibraries, branches, clearKey, getKey, recordAudit, setBranchesCache, t]);

  const updateBranch = useCallback(async (id: string, updates: Partial<SuperadminBranchRecord>): Promise<{ success: boolean; error?: string }> => {
    const target = branches.find((b) => b.id === id);
    const payload = buildBranchUpdatePayload(updates);
    const slot = `update:${id}:${JSON.stringify(payload)}`;
    try {
      const res = await updateSuperadminBranchApi(id, payload, getKey(slot));
      if (!res.success) { const msg = safeDomainMsg(res.message, t('TOAST_UPDATE_ERROR')); toast.error(msg, { id: `superadmin-branch-update-error:${id}` }); return { success: false, error: msg }; }
      clearKey(slot);
      setBranchesCache((prev) => prev.map((b) => (b.id === id ? { ...b, ...updates, lastAuditAction: 'Details Updated' } : b)));
      if (target) recordAudit({ branchId: target.id, branchCode: target.code, branchName: target.name, action: 'EDIT', performedBy: 'SuperAdmin', details: 'Address, contact or operational settings updated' });
      return { success: true };
    } catch {
      const msg = t('TOAST_UPDATE_ERROR'); toast.error(msg, { id: `superadmin-branch-update-error:${id}` }); return { success: false, error: msg };
    }
  }, [branches, clearKey, getKey, recordAudit, setBranchesCache, t]);

  const updateStatus = useCallback(async (id: string, status: BranchOperatingStatus, action: BranchAuditLog['action'], details: string, reason?: string, isArchived?: boolean): Promise<{ success: boolean; error?: string }> => {
    const target = branches.find((b) => b.id === id);
    const slot = `status:${id}:${status}:${reason ?? ''}`;
    try {
      const res = await updateSuperadminBranchStatusApi(id, status, reason, getKey(slot));
      if (!res.success) { const msg = safeDomainMsg(res.message, t('TOAST_STATUS_ERROR')); toast.error(msg, { id: `superadmin-branch-status-error:${id}` }); return { success: false, error: msg }; }
      clearKey(slot);
      setBranchesCache((prev) => prev.map((b) => (b.id === id ? { ...b, status, ...(isArchived !== undefined ? { isArchived } : {}), lastAuditAction: details } : b)));
      if (target) recordAudit({ branchId: target.id, branchCode: target.code, branchName: target.name, action, performedBy: 'SuperAdmin', details, reason });
      return { success: true };
    } catch {
      const msg = t('TOAST_STATUS_ERROR'); toast.error(msg, { id: `superadmin-branch-status-error:${id}` }); return { success: false, error: msg };
    }
  }, [branches, clearKey, getKey, recordAudit, setBranchesCache, t]);

  const activateBranch = useCallback((id: string) => updateStatus(id, 'active', 'ACTIVATE', 'Branch operational status set to Active'), [updateStatus]);
  const suspendBranch = useCallback((id: string, reason: string) => updateStatus(id, 'suspended', 'SUSPEND', 'Branch access blocked. Sibling branches unaffected.', reason), [updateStatus]);
  const deactivateBranch = useCallback((id: string) => updateStatus(id, 'deactivated', 'DEACTIVATE', 'Branch set to operationally inactive'), [updateStatus]);
  const restoreBranch = useCallback((id: string) => updateStatus(id, 'active', 'RESTORE', 'Archived branch restored to active status per policy', undefined, false), [updateStatus]);

  const closeBranch = useCallback(async (id: string, notes: string, forceSoftwareDecommission = false): Promise<{ success: boolean; error?: string }> => {
    const target = branches.find((b) => b.id === id);
    if (!target) return { success: false, error: 'Branch not found' };
    if (!forceSoftwareDecommission && target.memberDues > 0) {
      return { success: false, error: `Cannot close branch! ₹${target.memberDues} in member dues are pending settlement.` };
    }
    return updateStatus(id, 'closed', 'CLOSE', forceSoftwareDecommission ? 'SuperAdmin software decommission & manager credentials revoked' : 'Soft-closed without hard deletion. Records archived.', notes, true);
  }, [branches, updateStatus]);

  const transferManager = useCallback(async (id: string, newManager: { name: string; email: string; phone: string }, reason: string): Promise<{ success: boolean; error?: string }> => {
    const target = branches.find((b) => b.id === id);
    const slot = `transfer:${id}:${newManager.email}:${reason}`;
    try {
      const res = await transferSuperadminBranchManagerApi(id, newManager.name, newManager.email, getKey(slot), { managerPhone: newManager.phone, reason });
      if (!res.success) {
        const msg = safeDomainMsg(res.message, t('TOAST_TRANSFER_ERROR'));
        toast.error(msg, { id: `superadmin-branch-transfer-error:${id}` });
        return { success: false, error: msg };
      }
      clearKey(slot);
      setBranchesCache((prev) => prev.map((b) => (b.id === id ? { ...b, managerName: newManager.name, managerEmail: newManager.email, managerPhone: newManager.phone, lastAuditAction: `Manager Transferred to ${newManager.name}` } : b)));
      if (target) recordAudit({ branchId: target.id, branchCode: target.code, branchName: target.name, action: 'TRANSFER_MANAGER', performedBy: 'SuperAdmin', details: `Manager changed from "${target.managerName}" to "${newManager.name}"`, reason });
      return { success: true };
    } catch {
      const msg = t('TOAST_TRANSFER_ERROR');
      toast.error(msg, { id: `superadmin-branch-transfer-error:${id}` });
      return { success: false, error: msg };
    }
  }, [branches, clearKey, getKey, recordAudit, setBranchesCache, t]);

  const changePlan = useCallback(async (id: string, newPlan: string, capacity: number, allowedModules: Record<string, boolean>) => {
    const target = branches.find((b) => b.id === id);
    const slot = `plan:${id}:${newPlan}:${capacity}`;
    const res = await updateSuperadminBranchApi(id, { capacity: Number(capacity), allowedModules }, getKey(slot));
    if (!res.success) { toast.error(t('TOAST_PLAN_ERROR'), { id: `superadmin-branch-plan-error:${id}` }); return; }
    clearKey(slot);
    setBranchesCache((prev) => prev.map((b) => (b.id === id ? { ...b, plan: newPlan, capacity, allowedModules, lastAuditAction: `Plan Quota Updated: ${newPlan}` } : b)));
    if (target) recordAudit({ branchId: target.id, branchCode: target.code, branchName: target.name, action: 'CHANGE_PLAN', performedBy: 'SuperAdmin', details: `Plan changed to "${newPlan}", Capacity: ${capacity}` });
  }, [branches, clearKey, getKey, recordAudit, setBranchesCache, t]);

  return { createBranch, updateBranch, activateBranch, suspendBranch, deactivateBranch, closeBranch, restoreBranch, transferManager, changePlan };
}
