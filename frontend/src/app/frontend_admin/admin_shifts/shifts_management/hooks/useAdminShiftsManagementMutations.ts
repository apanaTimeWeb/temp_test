'use client';
// RESPONSIBILITY: Shift CRUD and toggle mutations with per-intent idempotency and safe error masking.

import {
  createAdminShift,
  deleteAdminShift,
  updateAdminShift,
} from '@/app/frontend_admin/admin_shifts/shifts_management/api/admin_shifts_management.api';
import { ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_admin/admin_shifts/shifts_management/api/admin_shifts_management.query_keys';
import { useAdminShiftsManagementImportMutation } from '@/app/frontend_admin/admin_shifts/shifts_management/hooks/useAdminShiftsManagementImportMutation';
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
import { toast } from '@/lib/toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';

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

  const invalidateShiftPeers = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.lists() }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'shifts', 'gap'] }),
      queryClient.invalidateQueries({ queryKey: ['admin_seat_matrix'] }),
      queryClient.invalidateQueries({ queryKey: ['admin_members_directory'] }),
      queryClient.invalidateQueries({ queryKey: ['admin_dashboard_overview'] }),
    ]);
  };

  const toggleMutation = useMutation({
    mutationFn: async (vars: { shiftId: string; status: 'ACTIVE' | 'INACTIVE'; idempotencyKey: string }) => {
      const res = await updateAdminShift(vars.shiftId, { status: vars.status }, vars.idempotencyKey);
      if (!res.success) throw toShiftsApiError(res, 'Failed to update shift status');
      return res;
    },
    onSuccess: async () => { toggleKeyRef.current = null; await invalidateShiftPeers(); },
  });

  const deleteMutation = useMutation({
    mutationFn: async (vars: { shiftId: string; idempotencyKey: string }) => {
      const res = await deleteAdminShift(vars.shiftId, vars.idempotencyKey);
      if (!res.success) throw toShiftsApiError(res, 'Failed to delete shift');
      return res;
    },
    onSuccess: async () => { deleteKeyRef.current = null; await invalidateShiftPeers(); },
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
    onSuccess: async () => { saveKeyRef.current = null; await invalidateShiftPeers(); },
  });

  const createMutation = useMutation({
    mutationFn: async (vars: { body: ReturnType<typeof buildShiftCreatePayload>; idempotencyKey: string }) => {
      const res = await createAdminShift(vars.body, vars.idempotencyKey);
      if (!res.success || !res.data || typeof res.data !== 'object' || !('id' in res.data)) {
        throw toShiftsApiError(res, 'Failed to create shift');
      }
      return res;
    },
    onSuccess: async () => { createKeyRef.current = null; await invalidateShiftPeers(); },
  });

  const handleToggleShiftActive = async (shiftId: string) => {
    const target = shifts.find((s) => s.id === shiftId);
    if (!target) return;
    const nextStatus = target.active ? 'INACTIVE' : 'ACTIVE';
    try {
      await toggleMutation.mutateAsync({ shiftId, status: nextStatus, idempotencyKey: resolveIdempotencyKey(toggleKeyRef, `${shiftId}:${nextStatus}`) });
      if (target.active) toast.info(`Shift "${target.name}" deactivated`, { id: 'admin-shifts-toggle' });
      else toast.success(`Shift "${target.name}" activated`, { id: 'admin-shifts-toggle' });
    } catch (err) {
      toast.error(resolveAdminShiftsManagementErrorMessage(err), { id: 'admin-shifts-toggle-error' });
    }
  };

  const handleDeleteShift = async (shiftId: string) => {
    const target = shifts.find((s) => s.id === shiftId);
    try {
      await deleteMutation.mutateAsync({ shiftId, idempotencyKey: resolveIdempotencyKey(deleteKeyRef, shiftId) });
      toast.success(`Shift "${target?.name || shiftId}" deleted`, { id: 'admin-shifts-delete' });
    } catch (err) {
      toast.error(resolveAdminShiftsManagementErrorMessage(err), { id: 'admin-shifts-delete-error' });
    }
  };

  const handleSaveShift = async (updatedShift: AdminShiftsShift): Promise<boolean> => {
    const sig = JSON.stringify({ id: updatedShift.id, name: updatedShift.name, startTime: updatedShift.startTime, endTime: updatedShift.endTime, capacity: updatedShift.capacity, active: updatedShift.active, monthlyPrice: updatedShift.monthlyPrice });
    try {
      await saveMutation.mutateAsync({ shift: updatedShift, idempotencyKey: resolveIdempotencyKey(saveKeyRef, sig) });
      toast.success(`Shift "${updatedShift.name}" updated`, { id: 'admin-shifts-save' });
      return true;
    } catch (err) {
      toast.error(resolveAdminShiftsManagementErrorMessage(err), { id: 'admin-shifts-save-error' });
      return false;
    }
  };

  const handleAddShift = async (newShift: AdminShiftsShift, fallbackBranchId: string | undefined): Promise<boolean> => {
    const body = buildShiftCreatePayload(newShift, newShift.branchId ?? resolveShiftBranchId(selectedBranchId, fallbackBranchId));
    try {
      await createMutation.mutateAsync({ body, idempotencyKey: resolveIdempotencyKey(createKeyRef, JSON.stringify(body)) });
      toast.success(`Shift "${newShift.name}" created`, { id: 'admin-shifts-create' });
      return true;
    } catch (err) {
      const msg = resolveAdminShiftsManagementErrorMessage(err);
      toast.error(msg, { id: 'admin-shifts-create-error' });
      return false;
    }
  };

  const { handleImportShifts } = useAdminShiftsManagementImportMutation(selectedBranchId, invalidateShiftPeers);
  const addShiftError = createMutation.isError ? resolveAdminShiftsManagementErrorMessage(createMutation.error) : null;
  return { handleToggleShiftActive, handleDeleteShift, handleSaveShift, handleAddShift, handleImportShifts, addShiftError, clearAddShiftError: () => createMutation.reset() };
}
