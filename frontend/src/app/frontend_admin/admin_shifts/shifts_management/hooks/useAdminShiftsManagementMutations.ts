'use client';
// RESPONSIBILITY: Shift CRUD and toggle mutations with per-intent idempotency and safe error masking.

import {
  createAdminShift,
  deleteAdminShift,
  updateAdminShift,
} from '@/app/frontend_admin/admin_shifts/shifts_management/api/admin_shifts_management.api';
import { ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_admin/admin_shifts/shifts_management/api/admin_shifts_management.query_keys';
import type { AdminShiftsShift } from '@/app/frontend_admin/admin_shifts/shifts_management/types/AdminShiftsManagementTypes';
import {
  buildShiftCreatePayload,
  resolveShiftBranchId,
} from '@/app/frontend_admin/admin_shifts/shifts_management/utils/adminShiftsManagementMapper';
import {
  resolveAdminShiftsManagementErrorMessage,
  toShiftsApiError,
} from '@/app/frontend_admin/admin_shifts/shifts_management/utils/resolveAdminShiftsManagementErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from '@/lib/toast';

type IdempotencySlot = { sig: string; key: string } | null;

function resolveIdempotencyKey(ref: { current: IdempotencySlot }, sig: string): string {
  if (ref.current && ref.current.sig === sig) return ref.current.key;
  const next = { sig, key: createIdempotencyKey() };
  ref.current = next;
  return next.key;
}

export function useAdminShiftsManagementMutations(
  shifts: readonly AdminShiftsShift[],
  selectedBranchId: string | undefined,
) {
  const queryClient = useQueryClient();
  const toggleKeyRef = useRef<IdempotencySlot>(null);
  const deleteKeyRef = useRef<IdempotencySlot>(null);
  const saveKeyRef = useRef<IdempotencySlot>(null);
  const createKeyRef = useRef<IdempotencySlot>(null);

  const toggleMutation = useMutation({
    mutationFn: async (vars: { shiftId: string; status: 'ACTIVE' | 'INACTIVE'; idempotencyKey: string }) => {
      const res = await updateAdminShift(vars.shiftId, { status: vars.status }, vars.idempotencyKey);
      if (!res.success) throw toShiftsApiError(res, 'Failed to update shift status');
      return res;
    },
    onSuccess: async () => { toggleKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.lists() }); },
  });

  const deleteMutation = useMutation({
    mutationFn: async (vars: { shiftId: string; idempotencyKey: string }) => {
      const res = await deleteAdminShift(vars.shiftId, vars.idempotencyKey);
      if (!res.success) throw toShiftsApiError(res, 'Failed to delete shift');
      return res;
    },
    onSuccess: async () => { deleteKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.lists() }); },
  });

  const saveMutation = useMutation({
    mutationFn: async (vars: { shift: AdminShiftsShift; idempotencyKey: string }) => {
      const res = await updateAdminShift(
        vars.shift.id,
        {
          name: vars.shift.name, startTime: vars.shift.startTime, endTime: vars.shift.endTime, capacity: vars.shift.capacity,
          status: vars.shift.active ? 'ACTIVE' : 'INACTIVE',
          ...(vars.shift.monthlyPrice !== undefined ? { monthlyFeeMinor: Math.max(0, Math.round(vars.shift.monthlyPrice * 100)) } : {}),
        },
        vars.idempotencyKey,
      );
      if (!res.success) throw toShiftsApiError(res, 'Failed to save shift changes');
      return res;
    },
    onSuccess: async () => { saveKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.lists() }); },
  });

  const createMutation = useMutation({
    mutationFn: async (vars: { body: ReturnType<typeof buildShiftCreatePayload>; idempotencyKey: string }) => {
      const res = await createAdminShift(vars.body, vars.idempotencyKey);
      if (!res.success || !res.data || typeof res.data !== 'object' || !('id' in res.data)) {
        throw toShiftsApiError(res, 'Failed to create shift');
      }
      return res;
    },
    onSuccess: async () => { createKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.lists() }); },
  });

  const handleToggleShiftActive = async (shiftId: string) => {
    const target = shifts.find((s) => s.id === shiftId);
    if (!target) return;
    const nextStatus = target.active ? 'INACTIVE' : 'ACTIVE';
    const key = resolveIdempotencyKey(toggleKeyRef, `${shiftId}:${nextStatus}`);
    try {
      await toggleMutation.mutateAsync({ shiftId, status: nextStatus, idempotencyKey: key });
      if (target.active) toast.info(`Shift "${target.name}" deactivated`, { id: 'admin-shifts-toggle' });
      else toast.success(`Shift "${target.name}" activated`, { id: 'admin-shifts-toggle' });
    } catch (err) {
      toast.error(resolveAdminShiftsManagementErrorMessage(err), { id: 'admin-shifts-toggle-error' });
    }
  };

  const handleDeleteShift = async (shiftId: string) => {
    const target = shifts.find((s) => s.id === shiftId);
    const key = resolveIdempotencyKey(deleteKeyRef, shiftId);
    try {
      await deleteMutation.mutateAsync({ shiftId, idempotencyKey: key });
      toast.success(`Shift "${target?.name || shiftId}" deleted`, { id: 'admin-shifts-delete' });
    } catch (err) {
      toast.error(resolveAdminShiftsManagementErrorMessage(err), { id: 'admin-shifts-delete-error' });
    }
  };

  const handleSaveShift = async (updatedShift: AdminShiftsShift) => {
    const sig = JSON.stringify({
      id: updatedShift.id, name: updatedShift.name, startTime: updatedShift.startTime,
      endTime: updatedShift.endTime, capacity: updatedShift.capacity,
      active: updatedShift.active, monthlyPrice: updatedShift.monthlyPrice,
    });
    const key = resolveIdempotencyKey(saveKeyRef, sig);
    try {
      await saveMutation.mutateAsync({ shift: updatedShift, idempotencyKey: key });
      toast.success(`Shift "${updatedShift.name}" updated`, { id: 'admin-shifts-save' });
    } catch (err) {
      toast.error(resolveAdminShiftsManagementErrorMessage(err), { id: 'admin-shifts-save-error' });
    }
  };

  const handleAddShift = async (newShift: AdminShiftsShift, fallbackBranchId: string | undefined) => {
    const branchId = newShift.branchId ?? resolveShiftBranchId(selectedBranchId, fallbackBranchId);
    const body = buildShiftCreatePayload(newShift, branchId);
    const key = resolveIdempotencyKey(createKeyRef, JSON.stringify(body));
    try {
      await createMutation.mutateAsync({ body, idempotencyKey: key });
      toast.success(`Shift "${newShift.name}" created`, { id: 'admin-shifts-create' });
    } catch (err) {
      toast.error(resolveAdminShiftsManagementErrorMessage(err), { id: 'admin-shifts-create-error' });
    }
  };

  const handleImportShifts = async (
    newShifts: AdminShiftsShift[],
    fallbackBranchId: string | undefined,
    branches: readonly { id: string; name: string }[] = [],
  ) => {
    const branchIdByName = new Map(branches.map((b) => [b.name.trim().toLowerCase(), b.id]));
    const defaultBranchId = resolveShiftBranchId(selectedBranchId, fallbackBranchId);
    try {
      await Promise.all(
        newShifts.map((s) => {
          const rowBranchId = s.branchId ?? (s.branchName ? branchIdByName.get(s.branchName.trim().toLowerCase()) : undefined) ?? defaultBranchId;
          return createAdminShift(buildShiftCreatePayload(s, rowBranchId), createIdempotencyKey());
        }),
      );
      await queryClient.invalidateQueries({ queryKey: ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.lists() });
      toast.success(`Imported ${newShifts.length} shift(s)`, { id: 'admin-shifts-import-success' });
    } catch (err) { toast.error(resolveAdminShiftsManagementErrorMessage(err), { id: 'admin-shifts-import-error' }); }
  };

  return { handleToggleShiftActive, handleDeleteShift, handleSaveShift, handleAddShift, handleImportShifts };
}
