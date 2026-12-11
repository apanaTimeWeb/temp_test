'use client';
// RESPONSIBILITY: Own state and lifecycle for Branch Management (Module 03).
import { useState, useCallback, useMemo, useEffect } from 'react';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { toast } from 'sonner';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import {
  fetchSuperadminBranchesApi,
  createSuperadminBranchApi,
  updateSuperadminBranchApi,
  updateSuperadminBranchStatusApi,
  transferSuperadminBranchManagerApi,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/api/superadmin_branches_overview.api';
import type { SuperadminBranchRecord, BranchAuditLog, BranchOperatingStatus } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';
import { INITIAL_BRANCHES_DATA, INITIAL_BRANCH_AUDIT_LOGS, SUPERADMIN_AVAILABLE_LIBRARIES } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/constants/SuperadminBranchesOverviewData';

export function useSuperadminBranchesOverview() {
  const [branches, setBranches] = useState<SuperadminBranchRecord[]>(() =>
    isFrontendDemoModeEnabled() ? INITIAL_BRANCHES_DATA : [],
  );
  const [auditLogs, setAuditLogs] = useState<BranchAuditLog[]>(() =>
    isFrontendDemoModeEnabled() ? INITIAL_BRANCH_AUDIT_LOGS : [],
  );

  const [availableLibraries, setAvailableLibraries] = useState<typeof SUPERADMIN_AVAILABLE_LIBRARIES>(() =>
    isFrontendDemoModeEnabled() ? SUPERADMIN_AVAILABLE_LIBRARIES : [],
  );

  useEffect(() => {
    let active = true;
    void fetchSuperadminBranchesApi().then((res) => {
      const items = extractSuperadminArray(res);
      if (active && items) {
        setBranches(items as any);
      }
    }).catch(() => undefined);
    void apiFetch<unknown>('/api/v1/superadmin/libraries', { method: 'GET' }).then((res) => {
      const items = extractSuperadminArray(res);
      if (!active || !items || items.length === 0) return;
      const mapped = items.map((raw) => {
        const lib = raw as Record<string, unknown>;
        return {
          id: String(lib.id ?? ''),
          name: String(lib.name ?? lib.libraryName ?? 'Library'),
          plan: String(lib.plan ?? 'Pro'),
          maxBranchesAllowed: Number(lib.maxBranchesAllowed ?? lib.maxBranches ?? 10),
          currentBranchCount: Number(lib.branches ?? lib.currentBranchCount ?? 0),
        };
      }).filter((l) => Boolean(l.id));
      if (mapped.length > 0) setAvailableLibraries(mapped);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  const [search, setSearch] = useState('');
  const [selectedLibraryId, setSelectedLibraryId] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | BranchOperatingStatus>('all');

  const recordAudit = useCallback((log: Omit<BranchAuditLog, 'id' | 'timestamp'>) => {
    const newLog: BranchAuditLog = {
      ...log,
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  }, []);

  const createBranch = useCallback(async (data: Omit<SuperadminBranchRecord, 'id' | 'createdAt' | 'status'>): Promise<{ success: boolean; error?: string }> => {
    const parentLib = availableLibraries.find((l) => l.id === data.libraryId);
    if (parentLib && parentLib.currentBranchCount >= parentLib.maxBranchesAllowed) {
      return {
        success: false,
        error: `Branch limit reached: Library "${parentLib.name}" already uses ${parentLib.currentBranchCount} of ${parentLib.maxBranchesAllowed} allowed branches. Please upgrade plan or request additional quota.`,
      };
    }
    const isDuplicate = branches.some((b) => b.code.trim().toUpperCase() === data.code.trim().toUpperCase());
    if (isDuplicate) {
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
    const allowedModuleList = Object.entries(data.allowedModules ?? {})
      .filter(([, enabled]) => Boolean(enabled))
      .map(([key]) => key);
    const backendPayload = {
      name: data.name.trim(),
      code: data.code.trim().toUpperCase(),
      libraryId: data.libraryId,
      city: data.city.trim(),
      ...(data.state?.trim() ? { state: data.state.trim() } : {}),
      address: data.address.trim(),
      capacity: Math.max(1, Number(data.capacity) || 1),
      shifts: Number((data as unknown as Record<string, unknown>).shifts) || 2,
      managerName: data.managerName.trim(),
      managerPhone: data.managerPhone.trim(),
      managerEmail: data.managerEmail.trim(),
      openingDate: data.openingDate,
      workingHours: data.workingHours,
      weeklyHolidays: data.weeklyHolidays,
      status: 'active' as const,
      allowedModules: allowedModuleList.length > 0 ? allowedModuleList : ['catalog', 'circulation', 'seats', 'fees'],
    };
    const res = await createSuperadminBranchApi(
      backendPayload as unknown as Omit<SuperadminBranchRecord, 'id' | 'createdAt'>,
      createIdempotencyKey(),
    );
    if (!res.success) {
      setBranches((prev) => prev.filter((b) => b.id !== newBranch.id));
      const errMsg = res.error || 'Failed to create branch on server';
      toast.error(errMsg);
      return { success: false, error: errMsg };
    }
    const createdId = res.data && typeof res.data === 'object' && 'id' in res.data ? String(res.data.id) : undefined;
    if (createdId) {
      setBranches((prev) => prev.map((b) => (b.id === newBranch.id ? { ...b, id: createdId } : b)));
    }
    recordAudit({
      branchId: createdId || newBranch.id, branchCode: newBranch.code, branchName: newBranch.name,
      action: 'CREATE', performedBy: 'SuperAdmin',
      details: `Created under tenant "${data.libraryName}" with capacity ${data.capacity}`,
    });
    return { success: true };
  }, [availableLibraries, branches, recordAudit]);

  const updateBranch = useCallback((id: string, updates: Partial<SuperadminBranchRecord>) => {
    setBranches((prev) => prev.map((b) => b.id === id ? { ...b, ...updates, lastAuditAction: 'Details Updated' } : b));
    void updateSuperadminBranchApi(id, {
      ...(updates.name !== undefined ? { name: updates.name } : {}),
      ...(updates.city !== undefined ? { city: updates.city } : {}),
      ...(updates.state !== undefined ? { state: updates.state } : {}),
      ...(updates.address !== undefined ? { address: updates.address } : {}),
      ...(updates.capacity !== undefined ? { capacity: Number(updates.capacity) } : {}),
      ...(updates.workingHours !== undefined ? { workingHours: updates.workingHours } : {}),
      ...(updates.weeklyHolidays !== undefined ? { weeklyHolidays: updates.weeklyHolidays } : {}),
      ...(updates.allowedModules !== undefined ? { allowedModules: updates.allowedModules } : {}),
    }, createIdempotencyKey()).catch((err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update branch details');
    });
    const target = branches.find((b) => b.id === id);
    if (target) recordAudit({ branchId: target.id, branchCode: target.code, branchName: target.name, action: 'EDIT', performedBy: 'SuperAdmin', details: 'Address, contact or operational settings updated' });
  }, [branches, recordAudit]);

  const updateStatus = useCallback((id: string, status: BranchOperatingStatus, action: BranchAuditLog['action'], details: string, reason?: string, isArchived?: boolean) => {
    setBranches((prev) => prev.map((b) => b.id === id ? { ...b, status, ...(isArchived !== undefined ? { isArchived } : {}), lastAuditAction: details } : b));
    void updateSuperadminBranchStatusApi(id, status, reason, createIdempotencyKey()).catch((err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update branch status');
    });
    const target = branches.find((b) => b.id === id);
    if (target) recordAudit({ branchId: target.id, branchCode: target.code, branchName: target.name, action, performedBy: 'SuperAdmin', details, reason });
  }, [branches, recordAudit]);

  const activateBranch = useCallback((id: string) => updateStatus(id, 'active', 'ACTIVATE', 'Branch operational status set to Active'), [updateStatus]);
  const suspendBranch = useCallback((id: string, reason: string) => updateStatus(id, 'suspended', 'SUSPEND', `Branch access blocked. Sibling branches unaffected.`, reason), [updateStatus]);
  const deactivateBranch = useCallback((id: string) => updateStatus(id, 'deactivated', 'DEACTIVATE', 'Branch set to operationally inactive'), [updateStatus]);

  const closeBranch = useCallback((id: string, notes: string, forceSoftwareDecommission = false): { success: boolean; error?: string } => {
    const target = branches.find((b) => b.id === id);
    if (!target) return { success: false, error: 'Branch not found' };
    if (!forceSoftwareDecommission) {
      if (target.memberDues > 0) return { success: false, error: `Cannot close branch! ₹${target.memberDues} in member dues are pending settlement.` };
    }
    updateStatus(
      id,
      'closed',
      'CLOSE',
      forceSoftwareDecommission
        ? 'SuperAdmin software decommission & manager credentials revoked'
        : 'Soft-closed without hard deletion. Records archived.',
      notes,
      true
    );
    return { success: true };
  }, [branches, updateStatus]);

  const restoreBranch = useCallback((id: string) => updateStatus(id, 'active', 'RESTORE', 'Archived branch restored to active status per policy', undefined, false), [updateStatus]);

  const transferManager = useCallback((id: string, newManager: { name: string; email: string; phone: string }, reason: string) => {
    setBranches((prev) => prev.map((b) => b.id === id ? { ...b, managerName: newManager.name, managerEmail: newManager.email, managerPhone: newManager.phone, lastAuditAction: `Manager Transferred to ${newManager.name}` } : b));
    void transferSuperadminBranchManagerApi(id, newManager.name, newManager.email, createIdempotencyKey(), {
      managerPhone: newManager.phone,
      reason,
    }).catch((err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to transfer branch manager');
    });
    const target = branches.find((b) => b.id === id);
    if (target) recordAudit({ branchId: target.id, branchCode: target.code, branchName: target.name, action: 'TRANSFER_MANAGER', performedBy: 'SuperAdmin', details: `Manager changed from "${target.managerName}" to "${newManager.name}"`, reason });
  }, [branches, recordAudit]);

  const changeAdmin = useCallback((id: string, newAdmin: { name: string; email: string }) => {
    setBranches((prev) => prev.map((b) => b.id === id ? { ...b, adminName: newAdmin.name, adminEmail: newAdmin.email, lastAuditAction: `Admin Assigned: ${newAdmin.name}` } : b));
    const target = branches.find((b) => b.id === id);
    if (target) recordAudit({ branchId: target.id, branchCode: target.code, branchName: target.name, action: 'CHANGE_ADMIN', performedBy: 'SuperAdmin', details: `Authorized Admin changed to "${newAdmin.name}"` });
  }, [branches, recordAudit]);

  const changePlan = useCallback((id: string, newPlan: string, capacity: number, allowedModules: Record<string, boolean>) => {
    setBranches((prev) => prev.map((b) => b.id === id ? { ...b, plan: newPlan, capacity, allowedModules, lastAuditAction: `Plan Quota Updated: ${newPlan}` } : b));
    const target = branches.find((b) => b.id === id);
    if (target) recordAudit({ branchId: target.id, branchCode: target.code, branchName: target.name, action: 'CHANGE_PLAN', performedBy: 'SuperAdmin', details: `Plan changed to "${newPlan}", Capacity: ${capacity}` });
  }, [branches, recordAudit]);

  const filteredBranches = useMemo(() => {
    return branches.filter((b) => {
      const matchSearch = !search.trim() ||
        b.name.toLowerCase().includes(search.toLowerCase()) ||
        b.code.toLowerCase().includes(search.toLowerCase()) ||
        b.city.toLowerCase().includes(search.toLowerCase()) ||
        b.libraryName.toLowerCase().includes(search.toLowerCase()) ||
        b.managerName.toLowerCase().includes(search.toLowerCase());
      const matchLibrary = selectedLibraryId === 'all' || b.libraryId === selectedLibraryId;
      const matchStatus = statusFilter === 'all' || b.status === statusFilter;
      return matchSearch && matchStatus && matchLibrary;
    });
  }, [branches, search, selectedLibraryId, statusFilter]);

  return {
    branches, filteredBranches, auditLogs, search, setSearch,
    selectedLibraryId, setSelectedLibraryId, statusFilter, setStatusFilter,
    availableLibraries,
    createBranch, updateBranch, activateBranch, suspendBranch,
    deactivateBranch, closeBranch, restoreBranch, transferManager,
    changeAdmin, changePlan,
  };
}
