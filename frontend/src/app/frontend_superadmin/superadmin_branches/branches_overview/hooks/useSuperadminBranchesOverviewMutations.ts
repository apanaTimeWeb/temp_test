// RESPONSIBILITY: Own branch mutation operations (create, update, status lifecycle, close, restore, manager/admin/plan updates).
// DATA FLOW: API (create/update/status/transfer) -> useSuperadminBranchesOverviewMutations -> useSuperadminBranchesOverview.
'use client';

import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { createIdempotencyKey } from '@/lib/api';
import { toast } from 'sonner';
import {
  createSuperadminBranchApi,
  updateSuperadminBranchApi,
  updateSuperadminBranchStatusApi,
  transferSuperadminBranchManagerApi,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/api/superadmin_branches_overview.api';
import { buildBranchCreatePayload } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_utils';
import type {
  SuperadminBranchRecord,
  BranchAuditLog,
  BranchOperatingStatus,
  SuperadminLibraryOption,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';

interface UseSuperadminBranchesOverviewMutationsParams {
  branches: SuperadminBranchRecord[];
  setBranches: Dispatch<SetStateAction<SuperadminBranchRecord[]>>;
  availableLibraries: SuperadminLibraryOption[];
  recordAudit: (log: Omit<BranchAuditLog, 'id' | 'timestamp'>) => void;
}

/**
 * @description Encapsulates all branch lifecycle mutations and toast error deduplication.
 * @dependencies Consumes branch API client and parent state setters from useSuperadminBranchesOverview.
 */
export function useSuperadminBranchesOverviewMutations({
  branches,
  setBranches,
  availableLibraries,
  recordAudit,
}: UseSuperadminBranchesOverviewMutationsParams) {
  const createBranch = useCallback(async (data: Omit<SuperadminBranchRecord, 'id' | 'createdAt' | 'status'>): Promise<{ success: boolean; error?: string }> => {
    const parentLib = availableLibraries.find((l) => l.id === data.libraryId);
    if (parentLib && parentLib.currentBranchCount >= parentLib.maxBranchesAllowed) {
      return {
        success: false,
        error: `Branch limit reached: Library "${parentLib.name}" already uses ${parentLib.currentBranchCount} of ${parentLib.maxBranchesAllowed} allowed branches. Please upgrade plan or request additional quota.`,
      };
    }
    if (branches.some((b) => b.code.trim().toUpperCase() === data.code.trim().toUpperCase())) {
      return { success: false, error: `Branch Code "${data.code}" already exists. Duplicate codes are forbidden.` };
    }
    const newBranch: SuperadminBranchRecord = {
      ...data,
      id: `br-${Date.now()}`,
      status: 'active',
      createdAt: new Date().toISOString().slice(0, 10),
      lastAuditAction: 'Branch Created (SuperAdmin)',
    };
    setBranches((prev) => [newBranch, ...prev]);
    const res = await createSuperadminBranchApi(buildBranchCreatePayload(data), createIdempotencyKey());
    if (!res.success) {
      setBranches((prev) => prev.filter((b) => b.id !== newBranch.id));
      const errMsg = res.error || 'Failed to create branch on server';
      toast.error(errMsg, { id: 'superadmin-branch-create-error' });
      return { success: false, error: errMsg };
    }
    const createdId = res.data && typeof res.data === 'object' && 'id' in res.data ? String(res.data.id) : undefined;
    if (createdId) {
      setBranches((prev) => prev.map((b) => (b.id === newBranch.id ? { ...b, id: createdId } : b)));
    }
    recordAudit({ branchId: createdId || newBranch.id, branchCode: newBranch.code, branchName: newBranch.name, action: 'CREATE', performedBy: 'SuperAdmin', details: `Created under tenant "${data.libraryName}" with capacity ${data.capacity}` });
    return { success: true };
  }, [availableLibraries, branches, recordAudit, setBranches]);

  const updateBranch = useCallback((id: string, updates: Partial<SuperadminBranchRecord>) => {
    const previousBranches = branches;
    const target = previousBranches.find((b) => b.id === id);
    setBranches(previousBranches.map((b) => (b.id === id ? { ...b, ...updates, lastAuditAction: 'Details Updated' } : b)));
    void updateSuperadminBranchApi(id, {
      ...(updates.name !== undefined && updates.name.trim() ? { name: updates.name.trim() } : {}),
      ...(updates.city !== undefined && updates.city.trim() ? { city: updates.city.trim() } : {}),
      ...(updates.state !== undefined && updates.state.trim() ? { state: updates.state.trim() } : {}),
      ...(updates.address !== undefined && updates.address.trim() ? { address: updates.address.trim() } : {}),
      ...(updates.pinCode !== undefined && updates.pinCode.trim() ? { pinCode: updates.pinCode.trim() } : {}),
      ...(updates.phone !== undefined && updates.phone.trim() ? { phone: updates.phone.trim() } : {}),
      ...(updates.email !== undefined && updates.email.trim() ? { email: updates.email.trim() } : {}),
      ...(updates.capacity !== undefined ? { capacity: Number(updates.capacity) } : {}),
      ...(updates.workingHours !== undefined ? { workingHours: updates.workingHours } : {}),
      ...(updates.weeklyHolidays !== undefined ? { weeklyHolidays: updates.weeklyHolidays } : {}),
      ...(updates.allowedModules !== undefined ? { allowedModules: updates.allowedModules } : {}),
    }, createIdempotencyKey())
      .then((res) => {
        if (!res.success) {
          setBranches(previousBranches);
          toast.error(res.message || 'Failed to update branch details', { id: `superadmin-branch-update-error:${id}` });
          return;
        }
        if (target) recordAudit({ branchId: target.id, branchCode: target.code, branchName: target.name, action: 'EDIT', performedBy: 'SuperAdmin', details: 'Address, contact or operational settings updated' });
      })
      .catch((err) => {
        setBranches(previousBranches);
        toast.error(err instanceof Error ? err.message : 'Failed to update branch details', { id: `superadmin-branch-update-error:${id}` });
      });
  }, [branches, recordAudit, setBranches]);

  const updateStatus = useCallback((id: string, status: BranchOperatingStatus, action: BranchAuditLog['action'], details: string, reason?: string, isArchived?: boolean) => {
    const previousBranches = branches;
    const target = previousBranches.find((b) => b.id === id);
    setBranches(previousBranches.map((b) => (b.id === id ? { ...b, status, ...(isArchived !== undefined ? { isArchived } : {}), lastAuditAction: details } : b)));
    void updateSuperadminBranchStatusApi(id, status, reason, createIdempotencyKey())
      .then((res) => {
        if (!res.success) {
          setBranches(previousBranches);
          toast.error(res.message || 'Failed to update branch status', { id: `superadmin-branch-status-error:${id}` });
          return;
        }
        if (target) recordAudit({ branchId: target.id, branchCode: target.code, branchName: target.name, action, performedBy: 'SuperAdmin', details, reason });
      })
      .catch((err) => {
        setBranches(previousBranches);
        toast.error(err instanceof Error ? err.message : 'Failed to update branch status', { id: `superadmin-branch-status-error:${id}` });
      });
  }, [branches, recordAudit, setBranches]);

  const activateBranch = useCallback((id: string) => updateStatus(id, 'active', 'ACTIVATE', 'Branch operational status set to Active'), [updateStatus]);
  const suspendBranch = useCallback((id: string, reason: string) => updateStatus(id, 'suspended', 'SUSPEND', 'Branch access blocked. Sibling branches unaffected.', reason), [updateStatus]);
  const deactivateBranch = useCallback((id: string) => updateStatus(id, 'deactivated', 'DEACTIVATE', 'Branch set to operationally inactive'), [updateStatus]);
  const restoreBranch = useCallback((id: string) => updateStatus(id, 'active', 'RESTORE', 'Archived branch restored to active status per policy', undefined, false), [updateStatus]);

  const closeBranch = useCallback((id: string, notes: string, forceSoftwareDecommission = false): { success: boolean; error?: string } => {
    const target = branches.find((b) => b.id === id);
    if (!target) return { success: false, error: 'Branch not found' };
    if (!forceSoftwareDecommission && target.memberDues > 0) {
      return { success: false, error: `Cannot close branch! ₹${target.memberDues} in member dues are pending settlement.` };
    }
    updateStatus(id, 'closed', 'CLOSE', forceSoftwareDecommission ? 'SuperAdmin software decommission & manager credentials revoked' : 'Soft-closed without hard deletion. Records archived.', notes, true);
    return { success: true };
  }, [branches, updateStatus]);

  const transferManager = useCallback((id: string, newManager: { name: string; email: string; phone: string }, reason: string) => {
    const previousBranches = branches;
    const target = previousBranches.find((b) => b.id === id);
    setBranches(previousBranches.map((b) => (b.id === id ? { ...b, managerName: newManager.name, managerEmail: newManager.email, managerPhone: newManager.phone, lastAuditAction: `Manager Transferred to ${newManager.name}` } : b)));
    void transferSuperadminBranchManagerApi(id, newManager.name, newManager.email, createIdempotencyKey(), { managerPhone: newManager.phone, reason })
      .then((res) => {
        if (!res.success) {
          setBranches(previousBranches);
          toast.error(res.message || 'Failed to transfer branch manager', { id: `superadmin-branch-transfer-error:${id}` });
          return;
        }
        if (target) recordAudit({ branchId: target.id, branchCode: target.code, branchName: target.name, action: 'TRANSFER_MANAGER', performedBy: 'SuperAdmin', details: `Manager changed from "${target.managerName}" to "${newManager.name}"`, reason });
      })
      .catch((err) => {
        setBranches(previousBranches);
        toast.error(err instanceof Error ? err.message : 'Failed to transfer branch manager', { id: `superadmin-branch-transfer-error:${id}` });
      });
  }, [branches, recordAudit, setBranches]);

  const changeAdmin = useCallback((id: string, newAdmin: { name: string; email: string }) => {
    setBranches((prev) => prev.map((b) => (b.id === id ? { ...b, adminName: newAdmin.name, adminEmail: newAdmin.email, lastAuditAction: `Admin Assigned: ${newAdmin.name}` } : b)));
    const target = branches.find((b) => b.id === id);
    if (target) recordAudit({ branchId: target.id, branchCode: target.code, branchName: target.name, action: 'CHANGE_ADMIN', performedBy: 'SuperAdmin', details: `Authorized Admin changed to "${newAdmin.name}"` });
  }, [branches, recordAudit, setBranches]);

  const changePlan = useCallback((id: string, newPlan: string, capacity: number, allowedModules: Record<string, boolean>) => {
    const previousBranches = branches;
    const target = previousBranches.find((b) => b.id === id);
    setBranches(previousBranches.map((b) => (b.id === id ? { ...b, plan: newPlan, capacity, allowedModules, lastAuditAction: `Plan Quota Updated: ${newPlan}` } : b)));
    void updateSuperadminBranchApi(id, { capacity: Number(capacity), allowedModules }, createIdempotencyKey())
      .then((res) => {
        if (!res.success) {
          setBranches(previousBranches);
          toast.error(res.message || 'Failed to persist branch capacity/module updates', { id: `superadmin-branch-plan-error:${id}` });
          return;
        }
        if (target) recordAudit({ branchId: target.id, branchCode: target.code, branchName: target.name, action: 'CHANGE_PLAN', performedBy: 'SuperAdmin', details: `Plan changed to "${newPlan}", Capacity: ${capacity}` });
      })
      .catch((err) => {
        setBranches(previousBranches);
        toast.error(err instanceof Error ? err.message : 'Failed to persist branch capacity/module updates', { id: `superadmin-branch-plan-error:${id}` });
      });
  }, [branches, recordAudit, setBranches]);

  return { createBranch, updateBranch, activateBranch, suspendBranch, deactivateBranch, closeBranch, restoreBranch, transferManager, changeAdmin, changePlan };
}
