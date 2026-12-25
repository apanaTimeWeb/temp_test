'use client';
// RESPONSIBILITY: Seat create/update/delete/status mutation hooks with fingerprinted idempotency and localized error masking.

import { ADMIN_SEATS_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_admin/admin_seats/seats_management/api/admin_seats_management.query_keys';
import {
  createAdminSeat,
  deleteAdminSeat,
  updateAdminSeatStatus,
  type AdminSeatBackendStatus,
} from '@/app/frontend_admin/admin_seats/seats_management/api/admin_seats_management.api';
import type { Seat, SeatStatus } from '@/app/frontend_admin/admin_seats/seats_management/types/AdminSeatsManagementComponentTypes';
import { toLocalCalendarIsoDate } from '@/app/frontend_admin/admin_seats/seats_management/utils/AdminSeatsManagementFilterUtils';
import { resolveAdminSeatsManagementErrorMessage, type SeatsManagementErrorMessages } from '@/app/frontend_admin/admin_seats/seats_management/utils/resolveAdminSeatsManagementErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { toast } from '@/lib/toast';

type FingerprintedKey = { sig: string; key: string } | null;

export interface SeatsManagementMutationMessages extends Partial<SeatsManagementErrorMessages> {
  statusUpdated?: (seatNo: string, statusLabel: string) => string;
  statusLabel?: (status: SeatStatus) => string;
  seatCreated?: string;
  seatUpdated?: string;
  seatDeleted?: (seatNo: string) => string;
}

type CreateVars = { branchId: string; seatCode: string; zoneLabel?: string; floorLabel?: string; shiftId?: string; status: AdminSeatBackendStatus; maintenanceNote?: string };
type UpdateVars = { seatId: string; seatCode?: string; zoneLabel?: string | null; floorLabel?: string | null; shiftId?: string | null; status?: AdminSeatBackendStatus; maintenanceNote?: string | null; lastMaintenanceDate?: string };
type ToggleVars = { seat: Seat; nextUiStatus: SeatStatus; nextBackendStatus: AdminSeatBackendStatus; today: string; idempotencyKey: string; isBrokenToggle?: boolean };

function resolveIdempotencyKey(ref: { current: FingerprintedKey }, sig: string): string {
  if (ref.current?.sig !== sig) ref.current = { sig, key: createIdempotencyKey() };
  return ref.current.key;
}

export function useAdminSeatsManagementMutations(messages: SeatsManagementMutationMessages = {}) {
  const queryClient = useQueryClient();
  const toggleKeyRef = useRef<FingerprintedKey>(null);
  const brokenKeyRef = useRef<FingerprintedKey>(null);
  const createKeyRef = useRef<FingerprintedKey>(null);
  const updateKeyRef = useRef<FingerprintedKey>(null);
  const deleteKeyRef = useRef<FingerprintedKey>(null);

  const invalidateSeatPeers = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.lists() }),
    queryClient.invalidateQueries({ queryKey: ['admin_seat_matrix'] }),
    queryClient.invalidateQueries({ queryKey: ['admin', 'shifts', 'gap'] }),
    queryClient.invalidateQueries({ queryKey: ['admin_dashboard_overview'] }),
  ]);

  const toggleMutation = useMutation({
    mutationFn: (v: ToggleVars) => updateAdminSeatStatus(v.seat.id, { status: v.nextBackendStatus, lastMaintenanceDate: v.today }, v.idempotencyKey),
    onSuccess: async (_d, v) => {
      if (v.isBrokenToggle) brokenKeyRef.current = null;
      else toggleKeyRef.current = null;
      await invalidateSeatPeers();
      const statusText = messages.statusLabel ? messages.statusLabel(v.nextUiStatus) : v.nextUiStatus;
      toast.success(messages.statusUpdated ? messages.statusUpdated(v.seat.seatNo, statusText) : `Seat ${v.seat.seatNo} marked ${statusText}`, { id: 'admin-seats-status-success' });
    },
    onError: (err) => toast.error(resolveAdminSeatsManagementErrorMessage(err, messages), { id: 'admin-seats-status-error' }),
  });

  const createMutation = useMutation({
    mutationFn: (v: CreateVars) => createAdminSeat(v, resolveIdempotencyKey(createKeyRef, JSON.stringify({ op: 'CREATE', v }))),
    onSuccess: async () => {
      createKeyRef.current = null;
      await invalidateSeatPeers();
      toast.success(messages.seatCreated ?? 'Seat created', { id: 'admin-seats-create-success' });
    },
    onError: (err) => toast.error(resolveAdminSeatsManagementErrorMessage(err, messages), { id: 'admin-seats-create-error' }),
  });

  const updateMutation = useMutation({
    mutationFn: (v: UpdateVars) => updateAdminSeatStatus(v.seatId, {
      ...(v.seatCode !== undefined ? { seatCode: v.seatCode } : {}),
      ...(v.zoneLabel !== undefined ? { zoneLabel: v.zoneLabel } : {}),
      ...(v.status !== undefined ? { status: v.status } : {}),
      ...(v.maintenanceNote !== undefined ? { maintenanceNote: v.maintenanceNote } : {}),
      ...(v.floorLabel !== undefined ? { floorLabel: v.floorLabel } : {}),
      ...(v.shiftId !== undefined ? { shiftId: v.shiftId } : {}),
      ...(v.lastMaintenanceDate ? { lastMaintenanceDate: v.lastMaintenanceDate } : {}),
    }, resolveIdempotencyKey(updateKeyRef, JSON.stringify({ op: 'UPDATE', v }))),
    onSuccess: async () => {
      updateKeyRef.current = null;
      await invalidateSeatPeers();
      toast.success(messages.seatUpdated ?? 'Seat updated', { id: 'admin-seats-update-success' });
    },
    onError: (err) => toast.error(resolveAdminSeatsManagementErrorMessage(err, messages), { id: 'admin-seats-update-error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (seat: Seat) => deleteAdminSeat(seat.id, resolveIdempotencyKey(deleteKeyRef, JSON.stringify({ op: 'DELETE', id: seat.id }))),
    onSuccess: async (_d, seat) => {
      deleteKeyRef.current = null;
      await invalidateSeatPeers();
      toast.success(messages.seatDeleted ? messages.seatDeleted(seat.seatNo) : `Seat ${seat.seatNo} deleted`, { id: 'admin-seats-delete-success' });
    },
    onError: (err) => toast.error(resolveAdminSeatsManagementErrorMessage(err, messages), { id: 'admin-seats-delete-error' }),
  });

  const handleToggleMaintenance = useCallback((seat: Seat) => {
    if (seat.status === 'Occupied') return;
    const nextUiStatus: SeatStatus = seat.status === 'Working' ? 'Maintenance' : 'Working';
    const nextBackendStatus: AdminSeatBackendStatus = nextUiStatus === 'Maintenance' ? 'MAINTENANCE' : 'FREE';
    const today = toLocalCalendarIsoDate();
    toggleMutation.mutate({ seat, nextUiStatus, nextBackendStatus, today, idempotencyKey: resolveIdempotencyKey(toggleKeyRef, JSON.stringify({ op: 'MAINT', id: seat.id, nextBackendStatus, today })) });
  }, [toggleMutation]);

  const handleToggleBroken = useCallback((seat: Seat) => {
    if (seat.status === 'Occupied') return;
    const nextUiStatus: SeatStatus = seat.status === 'Broken' ? 'Working' : 'Broken';
    const nextBackendStatus: AdminSeatBackendStatus = nextUiStatus === 'Broken' ? 'BROKEN' : 'FREE';
    const today = toLocalCalendarIsoDate();
    toggleMutation.mutate({ seat, nextUiStatus, nextBackendStatus, today, idempotencyKey: resolveIdempotencyKey(brokenKeyRef, JSON.stringify({ op: 'BROKEN', id: seat.id, nextBackendStatus, today })), isBrokenToggle: true });
  }, [toggleMutation]);

  return {
    isUpdating: toggleMutation.isPending || createMutation.isPending || updateMutation.isPending || deleteMutation.isPending,
    handleToggleMaintenance, handleToggleBroken,
    createSeat: createMutation.mutateAsync, updateSeat: updateMutation.mutateAsync, deleteSeat: deleteMutation.mutateAsync,
  };
}
