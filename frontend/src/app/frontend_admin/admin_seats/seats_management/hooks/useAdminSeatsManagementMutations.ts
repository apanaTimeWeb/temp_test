'use client';
// RESPONSIBILITY: Seat create/update/delete/status mutation hooks with per-intent idempotency and safe error masking.

import { ADMIN_SEATS_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_admin/admin_seats/seats_management/api/admin_seats_management.query_keys';
import {
  createAdminSeat,
  deleteAdminSeat,
  updateAdminSeatStatus,
  type AdminSeatBackendStatus,
} from '@/app/frontend_admin/admin_seats/seats_management/api/admin_seats_management.api';
import type { Seat, SeatStatus } from '@/app/frontend_admin/admin_seats/seats_management/types/AdminSeatsManagementComponentTypes';
import { resolveAdminSeatsManagementErrorMessage } from '@/app/frontend_admin/admin_seats/seats_management/utils/resolveAdminSeatsManagementErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

export function useAdminSeatsManagementMutations() {
  const queryClient = useQueryClient();
  const toggleKeyRef = useRef<string | null>(null);
  const brokenKeyRef = useRef<string | null>(null);
  const createKeyRef = useRef<string | null>(null);
  const updateKeyRef = useRef<string | null>(null);
  const deleteKeyRef = useRef<string | null>(null);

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
    onError: (err, vars) => {
      if (vars.isBrokenToggle) brokenKeyRef.current = null;
      else toggleKeyRef.current = null;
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
    }) => createAdminSeat(vars, createKeyRef.current ?? (createKeyRef.current = createIdempotencyKey())),
    onSuccess: async () => {
      createKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.lists() });
      toast.success('Seat created', { id: 'admin-seats-create-success' });
    },
    onError: (err) => {
      createKeyRef.current = null;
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
        updateKeyRef.current ?? (updateKeyRef.current = createIdempotencyKey()),
      ),
    onSuccess: async () => {
      updateKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.lists() });
      toast.success('Seat updated', { id: 'admin-seats-update-success' });
    },
    onError: (err) => {
      updateKeyRef.current = null;
      toast.error(resolveAdminSeatsManagementErrorMessage(err), { id: 'admin-seats-update-error' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (seat: Seat) => deleteAdminSeat(seat.id, deleteKeyRef.current ?? (deleteKeyRef.current = createIdempotencyKey())),
    onSuccess: async (_data, seat) => {
      deleteKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.lists() });
      toast.success(`Seat ${seat.seatNo} deleted`, { id: 'admin-seats-delete-success' });
    },
    onError: (err) => {
      deleteKeyRef.current = null;
      toast.error(resolveAdminSeatsManagementErrorMessage(err), { id: 'admin-seats-delete-error' });
    },
  });

  const handleToggleMaintenance = useCallback((seat: Seat) => {
    const nextUiStatus: SeatStatus = seat.status === 'Working' ? 'Maintenance' : 'Working';
    const nextBackendStatus: AdminSeatBackendStatus = nextUiStatus === 'Maintenance' ? 'MAINTENANCE' : 'FREE';
    const idempotencyKey = toggleKeyRef.current ?? (toggleKeyRef.current = createIdempotencyKey());
    toggleMutation.mutate({ seat, nextUiStatus, nextBackendStatus, today: new Date().toISOString().slice(0, 10), idempotencyKey });
  }, [toggleMutation]);

  const handleToggleBroken = useCallback((seat: Seat) => {
    const nextUiStatus: SeatStatus = seat.status === 'Broken' ? 'Working' : 'Broken';
    const nextBackendStatus: AdminSeatBackendStatus = nextUiStatus === 'Broken' ? 'BROKEN' : 'FREE';
    const idempotencyKey = brokenKeyRef.current ?? (brokenKeyRef.current = createIdempotencyKey());
    toggleMutation.mutate({ seat, nextUiStatus, nextBackendStatus, today: new Date().toISOString().slice(0, 10), idempotencyKey, isBrokenToggle: true });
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
