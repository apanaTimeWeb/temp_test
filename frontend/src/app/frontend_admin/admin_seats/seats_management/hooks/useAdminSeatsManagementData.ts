'use client';
// DATA FLOW: AdminSeatsManagementPage -> useAdminSeatsManagementData -> admin_seats_management.api -> backend.

import { ADMIN_SEATS_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_admin/admin_seats/seats_management/api/admin_seats_management.query_keys';
import {
  createAdminSeat,
  deleteAdminSeat,
  fetchAdminSeats,
  updateAdminSeatStatus,
  type AdminSeatBackendStatus,
} from '@/app/frontend_admin/admin_seats/seats_management/api/admin_seats_management.api';
import type { Seat, SeatStatus } from '@/app/frontend_admin/admin_seats/seats_management/types/AdminSeatsManagementComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { displayValue } from '@/lib/display_value';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

function mapSeatRow(
  r: Record<string, unknown>,
  branchNameById: Map<string, string>,
  fallbackBranchName: string | undefined,
): Seat {
  const st = String(r.status ?? '').trim().toUpperCase();
  const seatStatus: SeatStatus =
    st === 'BROKEN' ? 'Broken' : st === 'MAINTENANCE' || r.isActive === false ? 'Maintenance' : 'Working';
  const branchId = typeof r.branchId === 'string' ? r.branchId : '';
  const maintenanceRaw = r.lastMaintenanceDate ?? r.lastMaintenance ?? '';
  return {
    id: String(r.id ?? ''),
    seatNo: displayValue(r.seatCode ?? r.seatNumber ?? r.seatNo),
    branch: displayValue(r.branchName ?? branchNameById.get(branchId) ?? fallbackBranchName),
    branchId: branchId || undefined,
    zoneLabel: typeof r.zoneLabel === 'string' ? r.zoneLabel : undefined,
    maintenanceNote: typeof r.maintenanceNote === 'string' ? r.maintenanceNote : undefined,
    status: seatStatus,
    assignedTo: displayValue(r.assignedTo ?? r.student),
    lastMaintenance: displayValue(String(maintenanceRaw ?? '').slice(0, 10)),
  };
}

export function mapUiStatusToBackend(status: SeatStatus): AdminSeatBackendStatus {
  if (status === 'Broken') return 'BROKEN';
  if (status === 'Maintenance') return 'MAINTENANCE';
  return 'FREE';
}

export function useAdminSeatsManagementData(
  selectedBranchId: string | undefined,
  selectedBranchName: string | undefined,
  branches: readonly { id: string; name: string }[],
) {
  const queryClient = useQueryClient();
  const toggleKeyRef = useRef<string | null>(null);

  const seatsQuery = useQuery({
    queryKey: ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.list({ branchId: selectedBranchId }),
    queryFn: () => fetchAdminSeats(selectedBranchId),
    placeholderData: keepPreviousData,
  });

  const seats = useMemo(() => {
    const branchNameById = new Map((branches ?? []).map((b) => [b.id, b.name]));
    return (seatsQuery.data ?? []).map((raw) => mapSeatRow(raw, branchNameById, selectedBranchName));
  }, [seatsQuery.data, branches, selectedBranchName]);

  const toggleMutation = useMutation({
    mutationFn: (vars: {
      seat: Seat;
      nextUiStatus: SeatStatus;
      nextBackendStatus: AdminSeatBackendStatus;
      today: string;
      idempotencyKey: string;
    }) =>
      updateAdminSeatStatus(
        vars.seat.id,
        { status: vars.nextBackendStatus, lastMaintenanceDate: vars.today },
        vars.idempotencyKey,
      ),
    onSuccess: async (_data, vars) => {
      toggleKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.lists() });
      toast.success(`Seat ${vars.seat.seatNo} marked ${vars.nextUiStatus}`, { id: 'admin-seats-status-success' });
    },
    onError: (err) => {
      toggleKeyRef.current = null;
      toast.error(err instanceof ApiResponseError ? err.message : 'Failed to update seat status', { id: 'admin-seats-status-error' });
    },
  });

  const createMutation = useMutation({
    mutationFn: (vars: {
      branchId: string;
      seatCode: string;
      zoneLabel?: string;
      status: AdminSeatBackendStatus;
      maintenanceNote?: string;
    }) => createAdminSeat(vars, createIdempotencyKey()),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.lists() });
      toast.success('Seat created', { id: 'admin-seats-create-success' });
    },
    onError: (err) => {
      toast.error(err instanceof ApiResponseError ? err.message : 'Failed to create seat', { id: 'admin-seats-create-error' });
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
        createIdempotencyKey(),
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.lists() });
      toast.success('Seat updated', { id: 'admin-seats-update-success' });
    },
    onError: (err) => {
      toast.error(err instanceof ApiResponseError ? err.message : 'Failed to update seat', { id: 'admin-seats-update-error' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (seat: Seat) => deleteAdminSeat(seat.id, createIdempotencyKey()),
    onSuccess: async (_data, seat) => {
      await queryClient.invalidateQueries({ queryKey: ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.lists() });
      toast.success(`Seat ${seat.seatNo} deleted`, { id: 'admin-seats-delete-success' });
    },
    onError: (err) => {
      toast.error(err instanceof ApiResponseError ? err.message : 'Failed to delete seat', { id: 'admin-seats-delete-error' });
    },
  });

  const handleToggleMaintenance = useCallback((seat: Seat) => {
    const nextUiStatus: SeatStatus = seat.status === 'Working' ? 'Maintenance' : 'Working';
    const nextBackendStatus: AdminSeatBackendStatus = nextUiStatus === 'Maintenance' ? 'MAINTENANCE' : 'FREE';
    const today = new Date().toISOString().slice(0, 10);
    const idempotencyKey = toggleKeyRef.current ?? (toggleKeyRef.current = createIdempotencyKey());
    toggleMutation.mutate({ seat, nextUiStatus, nextBackendStatus, today, idempotencyKey });
  }, [toggleMutation]);

  const handleToggleBroken = useCallback((seat: Seat) => {
    const nextUiStatus: SeatStatus = seat.status === 'Broken' ? 'Working' : 'Broken';
    const nextBackendStatus: AdminSeatBackendStatus = nextUiStatus === 'Broken' ? 'BROKEN' : 'FREE';
    const today = new Date().toISOString().slice(0, 10);
    toggleMutation.mutate({ seat, nextUiStatus, nextBackendStatus, today, idempotencyKey: createIdempotencyKey() });
  }, [toggleMutation]);

  return {
    seats,
    isLoading: seatsQuery.isLoading,
    isError: seatsQuery.isError,
    error: seatsQuery.error,
    refetch: seatsQuery.refetch,
    isUpdating: toggleMutation.isPending || createMutation.isPending || updateMutation.isPending || deleteMutation.isPending,
    handleToggleMaintenance,
    handleToggleBroken,
    createSeat: createMutation.mutateAsync,
    updateSeat: updateMutation.mutateAsync,
    deleteSeat: deleteMutation.mutateAsync,
  };
}
