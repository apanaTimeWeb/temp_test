'use client';

import { ADMIN_SETTINGS_BRANCHES_QUERY_KEYS } from '@/app/frontend_admin/admin_settings/settings_branches/api/admin_settings_branches.query_keys';
import {
  fetchAdminSettingsBranchesEnvelope,
  upsertAdminSettingsBranchEnvelope,
} from '@/app/frontend_admin/admin_settings/settings_branches/api/admin_settings_branches.api';
import type { AdminBranchEditFormValues } from '@/app/frontend_admin/admin_settings/settings_branches/components/AdminSettingsBranchesEditModal';
import type { AdminSettingsBranchRecord } from '@/app/frontend_admin/admin_settings/settings_branches/types/AdminSettingsBranchesTypes';
import { createIdempotencyKey } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { displayValue } from '@/lib/display_value';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from 'sonner';

function mapBranchRow(r: Record<string, unknown>): AdminSettingsBranchRecord {
  return {
    id: String(r.id ?? ''),
    name: displayValue(r.name),
    code: displayValue(r.code),
    manager: displayValue(r.manager ?? r.managerName),
    phone: displayValue(r.phone),
    email: displayValue(r.email),
    address: displayValue(r.address),
    timing: displayValue(r.timing ?? r.timingLabel),
    totalCapacity: Number(r.totalCapacity ?? 0),
    status: String(r.status ?? 'ACTIVE').toUpperCase() === 'INACTIVE' ? 'Inactive' : 'Active',
  };
}

export function useAdminSettingsBranchesData() {
  const queryClient = useQueryClient();
  const saveKeyRef = useRef<string | null>(null);
  const toggleKeyRef = useRef<string | null>(null);

  const branchesQuery = useQuery({
    queryKey: ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.list(),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<AdminSettingsBranchRecord[]> => {
      const res = await fetchAdminSettingsBranchesEnvelope();
      if (!res.success) {
        throw new ApiResponseError(res.message || 'Failed to load branches');
      }
      const rows = Array.isArray(res.data)
        ? res.data
        : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
          ? ((res.data as { items: unknown[] }).items)
          : [];
      return (rows as Record<string, unknown>[]).map(mapBranchRow);
    },
  });

  const branches = branchesQuery.data ?? [];

  const saveMutation = useMutation({
    mutationFn: async (vars: {
      branchId: string;
      dtoPayload: Record<string, unknown>;
      idempotencyKey: string;
    }) => {
      const res = await upsertAdminSettingsBranchEnvelope(vars.branchId, vars.dtoPayload, vars.idempotencyKey);
      if (!res.success) {
        throw new ApiResponseError(res.message || 'Failed to update branch settings');
      }
      return res.data;
    },
    onSuccess: async () => {
      saveKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.lists() });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (vars: {
      branchId: string;
      status: 'ACTIVE' | 'INACTIVE';
      idempotencyKey: string;
    }) => {
      const res = await upsertAdminSettingsBranchEnvelope(
        vars.branchId,
        { status: vars.status },
        vars.idempotencyKey,
      );
      if (!res.success) {
        throw new ApiResponseError(res.message || 'Failed to update branch status');
      }
      return res.data;
    },
    onSuccess: async () => {
      toggleKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.lists() });
    },
  });

  const saveBranchEdit = async (branchId: string, values: AdminBranchEditFormValues, onDone: () => void) => {
    const cleanPhone = values.phone.trim();
    const cleanEmail = values.email.trim().toLowerCase();
    const cleanAddress = (values.address ?? '').trim();
    const dtoPayload = {
      managerName: values.manager.trim(),
      timingLabel: values.timing.trim(),
      totalCapacity: Math.max(0, Math.round(Number(values.totalCapacity) || 0)),
      status: values.status === 'Active' ? 'ACTIVE' : 'INACTIVE',
      ...(cleanPhone ? { phone: cleanPhone } : {}),
      ...(cleanEmail ? { email: cleanEmail } : {}),
      ...(cleanAddress ? { address: cleanAddress } : {}),
    };
    const idempotencyKey = saveKeyRef.current ?? (saveKeyRef.current = createIdempotencyKey());
    try {
      await saveMutation.mutateAsync({ branchId, dtoPayload, idempotencyKey });
      toast.success(`Branch "${values.name}" details updated successfully`, { id: `admin-branch-save-${branchId}` });
      onDone();
    } catch (err) {
      toast.error(err instanceof ApiResponseError ? err.message : 'Failed to update branch settings', { id: 'admin-branch-save-error' });
    }
  };

  const toggleBranchStatus = async (branchId: string) => {
    const target = branches.find((b) => b.id === branchId);
    if (!target) return;
    const newStatus: 'Active' | 'Inactive' = target.status === 'Active' ? 'Inactive' : 'Active';
    const idempotencyKey = toggleKeyRef.current ?? (toggleKeyRef.current = createIdempotencyKey());
    try {
      await toggleMutation.mutateAsync({
        branchId,
        status: newStatus === 'Active' ? 'ACTIVE' : 'INACTIVE',
        idempotencyKey,
      });
      toast.success(
        newStatus === 'Inactive'
          ? `Branch "${target.name}" deactivated successfully. New seat allocations paused.`
          : `Branch "${target.name}" activated successfully.`,
        { id: `admin-branch-toggle-${branchId}` }
      );
    } catch (err) {
      toast.error(err instanceof ApiResponseError ? err.message : 'Failed to update branch status', { id: 'admin-branch-status-error' });
    }
  };

  return {
    branches,
    isLoading: branchesQuery.isLoading,
    isError: branchesQuery.isError,
    error: branchesQuery.error,
    refetch: branchesQuery.refetch,
    isUpdating: saveMutation.isPending || toggleMutation.isPending,
    saveBranchEdit,
    toggleBranchStatus,
  };
}
