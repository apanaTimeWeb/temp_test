'use client';
// RESPONSIBILITY: Seat create/update/delete/status mutation hooks with fingerprinted idempotency and safe error masking.

import { ADMIN_SEATS_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_admin/admin_seats/seats_management/api/admin_seats_management.query_keys';
import {
  createAdminSeat,
  deleteAdminSeat,
  updateAdminSeatStatus,
  type AdminSeatBackendStatus,
} from '@/app/frontend_admin/admin_seats/seats_management/api/admin_seats_management.api';
import type { Seat, SeatStatus } from '@/app/frontend_admin/admin_seats/seats_management/types/AdminSeatsManagementComponentTypes';
import { toLocalCalendarIsoDate } from '@/app/frontend_admin/admin_seats/seats_management/utils/AdminSeatsManagementFilterUtils';
import { resolveAdminSeatsManagementErrorMessage } from '@/app/frontend_admin/admin_seats/seats_management/utils/resolveAdminSeatsManagementErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { toast } from '@/lib/toast';

type FingerprintedKey = { sig: string; key: string } | null;

function resolveIdempotencyKey(ref: { current: FingerprintedKey }, sig: string): string {
  if (ref.current?.sig !== sig) ref.current = { sig, key: createIdempotencyKey() };
  return ref.current.key;
}

export function useAdminSeatsManagementMutations() {
  const queryClient = useQueryClient();
  const toggleKeyRef = useRef<FingerprintedKey>(null);
  const brokenKeyRef = useRef<FingerprintedKey>(null);
  const createKeyRef = useRef<FingerprintedKey>(null);
  const updateKeyRef = useRef<FingerprintedKey>(null);
  const deleteKeyRef = useRef<FingerprintedKey>(null);

  const toggleMutation = useMutation({
    mutationFn: (vars: {
      seat: Seat;
      nextUiStatus: SeatStatus;
      nextBackendStatus: AdminSeatBackendStatus;
      today: string;
      idempotencyKey: string;
      isBrokenToggle?: boolean;
    }) =>
      updateAdminSeatStatus(
        vars.seat.id,
        { status: vars.nextBackendStatus, lastMaintenanceDate: vars.today },
        vars.idempotencyKey,
      ),
    onSuccess: async (_data, vars) => {
      if (vars.isBrokenToggle) brokenKeyRef.current = null;
      else toggleKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.lists() });
      toast.success(`Seat ${vars.seat.seatNo} marked ${vars.nextUiStatus}`, { id: 'admin-seats-status-success' });
    },
    onError: (err) => {
      toast.error(resolveAdminSeatsManagementErrorMessage(err), { id: 'admin-seats-status-error' });
    },
  });

  const createMutation = useMutation({
    mutationFn: (vars: {
      branchId: string;
      seatCode: string;
      zoneLabel?: string;
      status: AdminSeatBackendStatus;
      maintenanceNote?: string;
    }) => createAdminSeat(vars, resolveIdempotencyKey(createKeyRef, JSON.stringify({ op: 'CREATE', vars }))),
    onSuccess: async () => {
      createKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.lists() });
      toast.success('Seat created', { id: 'admin-seats-create-success' });
    },
    onError: (err) => {
      toast.error(resolveAdminSeatsManagementErrorMessage(err), { id: 'admin-seats-create-error' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (vars: {
      seatId: string;
      seatCode: string;
      zoneLabel?: string;
      status: AdminSeatBackendStatus;
      maintenanceNote?: string;
      lastMaintenanceDate?: string;
    }) =>
      updateAdminSeatStatus(
        vars.seatId,
        {
          seatCode: vars.seatCode,
          zoneLabel: vars.zoneLabel,
          status: vars.status,
          maintenanceNote: vars.maintenanceNote,
          ...(vars.lastMaintenanceDate ? { lastMaintenanceDate: vars.lastMaintenanceDate } : {}),
        },
        resolveIdempotencyKey(updateKeyRef, JSON.stringify({ op: 'UPDATE', vars })),
      ),
    onSuccess: async () => {
      updateKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.lists() });
      toast.success('Seat updated', { id: 'admin-seats-update-success' });
    },
    onError: (err) => {
      toast.error(resolveAdminSeatsManagementErrorMessage(err), { id: 'admin-seats-update-error' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (seat: Seat) =>
      deleteAdminSeat(seat.id, resolveIdempotencyKey(deleteKeyRef, JSON.stringify({ op: 'DELETE', id: seat.id }))),
    onSuccess: async (_data, seat) => {
      deleteKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.lists() });
      toast.success(`Seat ${seat.seatNo} deleted`, { id: 'admin-seats-delete-success' });
    },
    onError: (err) => {
      toast.error(resolveAdminSeatsManagementErrorMessage(err), { id: 'admin-seats-delete-error' });
    },
  });

  const handleToggleMaintenance = useCallback((seat: Seat) => {
    const nextUiStatus: SeatStatus = seat.status === 'Working' ? 'Maintenance' : 'Working';
    const nextBackendStatus: AdminSeatBackendStatus = nextUiStatus === 'Maintenance' ? 'MAINTENANCE' : 'FREE';
    const today = toLocalCalendarIsoDate();
    const idempotencyKey = resolveIdempotencyKey(toggleKeyRef, JSON.stringify({ op: 'MAINT', id: seat.id, nextBackendStatus, today }));
    toggleMutation.mutate({ seat, nextUiStatus, nextBackendStatus, today, idempotencyKey });
  }, [toggleMutation]);

  const handleToggleBroken = useCallback((seat: Seat) => {
    const nextUiStatus: SeatStatus = seat.status === 'Broken' ? 'Working' : 'Broken';
    const nextBackendStatus: AdminSeatBackendStatus = nextUiStatus === 'Broken' ? 'BROKEN' : 'FREE';
    const today = toLocalCalendarIsoDate();
    const idempotencyKey = resolveIdempotencyKey(brokenKeyRef, JSON.stringify({ op: 'BROKEN', id: seat.id, nextBackendStatus, today }));
    toggleMutation.mutate({ seat, nextUiStatus, nextBackendStatus, today, idempotencyKey, isBrokenToggle: true });
  }, [toggleMutation]);

  return {
    isUpdating: toggleMutation.isPending || createMutation.isPending || updateMutation.isPending || deleteMutation.isPending,
    handleToggleMaintenance,
    handleToggleBroken,
    createSeat: createMutation.mutateAsync,
    updateSeat: updateMutation.mutateAsync,
    deleteSeat: deleteMutation.mutateAsync,
  };
}
