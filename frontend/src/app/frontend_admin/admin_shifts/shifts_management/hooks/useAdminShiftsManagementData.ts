'use client';

import { ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_admin/admin_shifts/shifts_management/api/admin_shifts_management.query_keys';
import {
  createAdminShift,
  deleteAdminShift,
  fetchAdminShifts,
  updateAdminShift,
} from '@/app/frontend_admin/admin_shifts/shifts_management/api/admin_shifts_management.api';
import type { AdminShiftsShift } from '@/app/frontend_admin/admin_shifts/shifts_management/types/AdminShiftsManagementTypes';
import { createIdempotencyKey } from '@/lib/api';
import { displayValue } from '@/lib/display_value';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useRef } from 'react';
import { toast } from 'sonner';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;

function mapShiftRow(
  r: Record<string, unknown>,
  branchNameById: Map<string, string>,
  fallbackBranchName: string | undefined
): AdminShiftsShift {
  const resolvedRupees =
    r.monthlyFeeMinor !== undefined
      ? Math.round(Number(r.monthlyFeeMinor) / 100)
      : r.feeMinor !== undefined
        ? Math.round(Number(r.feeMinor) / 100)
        : typeof r.feeRupees === 'number'
          ? r.feeRupees
          : undefined;
  const branchId = typeof r.branchId === 'string' ? r.branchId : '';
  return {
    id: String(r.id ?? ''),
    name: displayValue(r.name),
    startTime: String(r.startTime ?? '06:00'),
    endTime: String(r.endTime ?? '12:00'),
    capacity: Number(r.capacity ?? 0),
    occupancy: Number(r.occupancy ?? 0),
    active: r.active !== false && String(r.status ?? 'ACTIVE').toUpperCase() !== 'INACTIVE',
    branchName: String(r.branchName ?? branchNameById.get(branchId) ?? fallbackBranchName ?? ''),
    ...(resolvedRupees !== undefined ? { monthlyPrice: resolvedRupees } : {}),
  };
}

export function useAdminShiftsManagementData(
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined,
  branches: readonly { id: string; name: string }[]
) {
  const queryClient = useQueryClient();
  const toggleKeyRef = useRef<string | null>(null);
  const deleteKeyRef = useRef<string | null>(null);
  const saveKeyRef = useRef<string | null>(null);
  const createKeyRef = useRef<string | null>(null);

  const shiftsQuery = useQuery({
    queryKey: ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.list({ branchId: selectedBranchId }),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await fetchAdminShifts(selectedBranchId);
      if (!res.success) {
        throw new Error(res.message || 'Failed to load shifts');
      }
      const rows = Array.isArray(res.data) ? res.data : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items) ? ((res.data as { items: unknown[] }).items) : [];
      return rows as Record<string, unknown>[];
    },
  });

  const shifts = useMemo(() => {
    const branchNameById = new Map((branches ?? []).map((b) => [b.id, b.name]));
    return (shiftsQuery.data ?? []).map((raw) => mapShiftRow(raw, branchNameById, selectedBranchName));
  }, [shiftsQuery.data, branches, selectedBranchName]);

  const toggleMutation = useMutation({
    mutationFn: async (vars: { shiftId: string; status: 'ACTIVE' | 'INACTIVE'; idempotencyKey: string }) => {
      const res = await updateAdminShift(vars.shiftId, { status: vars.status }, vars.idempotencyKey);
      if (!res.success) throw new Error(res.message || 'Failed to update shift status');
      return res;
    },
    onSuccess: async () => {
      toggleKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.lists() });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (vars: { shiftId: string; idempotencyKey: string }) => {
      const res = await deleteAdminShift(vars.shiftId, vars.idempotencyKey);
      if (!res.success) throw new Error(res.message || 'Failed to delete shift');
      return res;
    },
    onSuccess: async () => {
      deleteKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.lists() });
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (vars: { shift: AdminShiftsShift; idempotencyKey: string }) => {
      const res = await updateAdminShift(
        vars.shift.id,
        {
          name: vars.shift.name,
          startTime: vars.shift.startTime,
          endTime: vars.shift.endTime,
          capacity: vars.shift.capacity,
          status: vars.shift.active ? 'ACTIVE' : 'INACTIVE',
          ...(vars.shift.monthlyPrice !== undefined ? { monthlyFeeMinor: Math.max(0, Math.round(vars.shift.monthlyPrice * 100)) } : {}),
        },
        vars.idempotencyKey,
      );
      if (!res.success) throw new Error(res.message || 'Failed to save shift changes');
      return res;
    },
    onSuccess: async () => {
      saveKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.lists() });
    },
  });

  const createMutation = useMutation({
    mutationFn: async (vars: {
      body: { branchId?: string; name: string; startTime: string; endTime: string; capacity: number; monthlyFeeMinor: number };
      idempotencyKey: string;
    }) => {
      const res = await createAdminShift(vars.body, vars.idempotencyKey);
      if (!res.success || !res.data || typeof res.data !== 'object' || !('id' in res.data)) {
        throw new Error(res.message || 'Failed to create shift');
      }
      return res;
    },
    onSuccess: async () => {
      createKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.lists() });
    },
  });

  const handleToggleShiftActive = async (shiftId: string) => {
    const target = shifts.find((s) => s.id === shiftId);
    if (!target) return;
    const nextActive = !target.active;
    const idempotencyKey = toggleKeyRef.current ?? (toggleKeyRef.current = createIdempotencyKey());
    try {
      await toggleMutation.mutateAsync({ shiftId, status: nextActive ? 'ACTIVE' : 'INACTIVE', idempotencyKey });
      if (target.active) toast.info(`Shift "${target.name}" deactivated`, { id: 'admin-shifts-toggle' });
      else toast.success(`Shift "${target.name}" activated`, { id: 'admin-shifts-toggle' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update shift status', { id: 'admin-shifts-toggle-error' });
    }
  };

  const handleDeleteShift = async (shiftId: string) => {
    const target = shifts.find((s) => s.id === shiftId);
    const idempotencyKey = deleteKeyRef.current ?? (deleteKeyRef.current = createIdempotencyKey());
    try {
      await deleteMutation.mutateAsync({ shiftId, idempotencyKey });
      toast.success(`Shift "${target?.name || shiftId}" deleted`, { id: 'admin-shifts-delete' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete shift', { id: 'admin-shifts-delete-error' });
    }
  };

  const handleSaveShift = async (updatedShift: AdminShiftsShift) => {
    const idempotencyKey = saveKeyRef.current ?? (saveKeyRef.current = createIdempotencyKey());
    try {
      await saveMutation.mutateAsync({ shift: updatedShift, idempotencyKey });
      toast.success(`Shift "${updatedShift.name}" updated`, { id: 'admin-shifts-save' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save shift changes', { id: 'admin-shifts-save-error' });
    }
  };

  const handleAddShift = async (newShift: AdminShiftsShift, fallbackBranchId: string | undefined) => {
    const branchId = (selectedBranchId && selectedBranchId !== 'all' ? selectedBranchId : undefined) ?? fallbackBranchId;
    const idempotencyKey = createKeyRef.current ?? (createKeyRef.current = createIdempotencyKey());
    try {
      await createMutation.mutateAsync({
        body: {
          ...(branchId && UUID_PATTERN.test(branchId) ? { branchId } : {}),
          name: newShift.name,
          startTime: newShift.startTime,
          endTime: newShift.endTime,
          capacity: newShift.capacity,
          monthlyFeeMinor: Math.max(0, Math.round((newShift.monthlyPrice ?? 0) * 100)),
        },
        idempotencyKey,
      });
      toast.success(`Shift "${newShift.name}" created`, { id: 'admin-shifts-create' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create shift', { id: 'admin-shifts-create-error' });
    }
  };

  const handleImportShifts = async (newShifts: AdminShiftsShift[], fallbackBranchId: string | undefined) => {
    const branchId = (selectedBranchId && selectedBranchId !== 'all' ? selectedBranchId : undefined) ?? fallbackBranchId;
    try {
      await Promise.all(
        newShifts.map((s) =>
          createAdminShift(
            {
              ...(branchId && UUID_PATTERN.test(branchId) ? { branchId } : {}),
              name: s.name,
              startTime: s.startTime,
              endTime: s.endTime,
              capacity: s.capacity,
              monthlyFeeMinor: Math.max(0, Math.round((s.monthlyPrice ?? 0) * 100)),
            },
            createIdempotencyKey(),
          ),
        ),
      );
      await queryClient.invalidateQueries({ queryKey: ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.lists() });
      toast.success(`Imported ${newShifts.length} shift(s)`, { id: 'admin-shifts-import-success' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to import shifts', { id: 'admin-shifts-import-error' });
    }
  };

  return {
    shifts,
    isLoading: shiftsQuery.isLoading,
    isError: shiftsQuery.isError,
    error: shiftsQuery.error,
    refetch: shiftsQuery.refetch,
    handleToggleShiftActive,
    handleDeleteShift,
    handleSaveShift,
    handleAddShift,
    handleImportShifts,
  };
}
