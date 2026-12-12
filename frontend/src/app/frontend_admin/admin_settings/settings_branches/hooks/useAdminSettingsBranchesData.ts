'use client';

import {
  fetchAdminSettingsBranchesEnvelope,
  upsertAdminSettingsBranchEnvelope,
} from '@/app/frontend_admin/admin_settings/settings_branches/api/admin_settings_branches.api';
import type { AdminBranchEditFormValues } from '@/app/frontend_admin/admin_settings/settings_branches/components/AdminSettingsBranchesEditModal';
import { ADMIN_SETTINGS_BRANCHES_DEMO_DATA } from '@/app/frontend_admin/admin_settings/settings_branches/config/admin_settings_branches.demo_data';
import type { AdminSettingsBranchRecord } from '@/app/frontend_admin/admin_settings/settings_branches/types/AdminSettingsBranchesTypes';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

function mapBranchRow(r: Record<string, unknown>): AdminSettingsBranchRecord {
  return {
    id: String(r.id ?? ''),
    name: String(r.name ?? 'Branch'),
    code: String(r.code ?? ''),
    manager: String(r.manager ?? r.managerName ?? ''),
    phone: String(r.phone ?? ''),
    email: String(r.email ?? ''),
    address: String(r.address ?? ''),
    timing: String(r.timing ?? r.timingLabel ?? ''),
    totalCapacity: Number(r.totalCapacity ?? 0),
    status: String(r.status ?? 'ACTIVE').toUpperCase() === 'INACTIVE' ? 'Inactive' : 'Active',
  };
}

export function useAdminSettingsBranchesData(isDemoMode: boolean) {
  const [branches, setBranches] = useState<AdminSettingsBranchRecord[]>(() =>
    isDemoMode ? ADMIN_SETTINGS_BRANCHES_DEMO_DATA : []
  );

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchAdminSettingsBranchesEnvelope()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load branches', { id: 'admin-branches-load-error' });
          return;
        }
        const rows = Array.isArray(res.data)
          ? res.data
          : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? ((res.data as { items: unknown[] }).items)
            : [];
        setBranches((rows as Record<string, unknown>[]).map(mapBranchRow));
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Failed to load branches', { id: 'admin-branches-load-error' });
        }
      });
    return () => { active = false; };
  }, [isDemoMode]);

  const saveBranchEdit = async (branchId: string, values: AdminBranchEditFormValues, onDone: () => void) => {
    const localUpdates = {
      name: values.name,
      code: values.code,
      manager: values.manager.trim(),
      phone: values.phone.trim(),
      email: values.email.trim(),
      address: values.address,
      timing: values.timing.trim(),
      totalCapacity: Number(values.totalCapacity) || 0,
      status: values.status,
    };
    const dtoPayload = {
      managerName: values.manager.trim(),
      timingLabel: values.timing.trim(),
      totalCapacity: Math.max(0, Math.round(Number(values.totalCapacity) || 0)),
      status: values.status === 'Active' ? 'ACTIVE' : 'INACTIVE',
    };
    if (!isDemoMode) {
      try {
        const res = await upsertAdminSettingsBranchEnvelope(branchId, dtoPayload);
        if (!res.success) {
          toast.error(res.message || 'Failed to update branch settings', { id: 'admin-branch-save-error' });
          return;
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update branch settings', { id: 'admin-branch-save-error' });
        return;
      }
    }
    setBranches((prev) => prev.map((b) => (b.id === branchId ? { ...b, ...localUpdates } : b)));
    toast.success(`Branch "${values.name}" details updated successfully`, { id: `admin-branch-save-${branchId}` });
    onDone();
  };

  const toggleBranchStatus = async (branchId: string) => {
    const target = branches.find((b) => b.id === branchId);
    if (!target) return;
    const newStatus: 'Active' | 'Inactive' = target.status === 'Active' ? 'Inactive' : 'Active';
    if (!isDemoMode) {
      try {
        const res = await upsertAdminSettingsBranchEnvelope(branchId, { status: newStatus === 'Active' ? 'ACTIVE' : 'INACTIVE' });
        if (!res.success) {
          toast.error(res.message || 'Failed to update branch status', { id: 'admin-branch-status-error' });
          return;
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update branch status', { id: 'admin-branch-status-error' });
        return;
      }
    }
    setBranches((prev) => prev.map((b) => (b.id === branchId ? { ...b, status: newStatus } : b)));
    toast.success(
      newStatus === 'Inactive'
        ? `Branch "${target.name}" deactivated successfully. New seat allocations paused.`
        : `Branch "${target.name}" activated successfully.`,
      { id: `admin-branch-toggle-${branchId}` }
    );
  };

  return { branches, saveBranchEdit, toggleBranchStatus };
}
