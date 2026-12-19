'use client';

import { ApiResponseError } from '@/lib/apiSchema';
import { ADMIN_SEAT_MATRIX_QUERY_KEYS } from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix.query_keys';
import {
  allocateAdminMatrixSeat,
  createAdminMatrixSeat,
  updateAdminMatrixSeatShift,
  updateAdminSeatMatrixStatus,
  vacateAdminMatrixSeat,
} from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix_api';
import type { SeatAllocationInput } from '@/app/frontend_admin/admin_seats/seats_matrix/components/AdminSeatsMatrixSeatDetailModal';
import type { AdminSeatMatrixSeatMatrixViewModel } from '@/app/frontend_admin/admin_seats/seats_matrix/types/AdminSeatsMatrixTypes';
import { createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from 'sonner';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;

export function useAdminSeatsMatrixMutations() {
  const queryClient = useQueryClient();
  const statusKeyRef = useRef<string | null>(null);

  const statusMutation = useMutation({
    mutationFn: ({ uuid, status, idempotencyKey }: { uuid: string; status: string; idempotencyKey: string }) =>
      updateAdminSeatMatrixStatus(uuid, status, idempotencyKey),
    onSuccess: () => {
      statusKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_SEAT_MATRIX_QUERY_KEYS.all });
    },
  });

  const allocateMutation = useMutation({
    mutationFn: ({
      uuid,
      body,
      idempotencyKey,
    }: {
      uuid: string;
      body: Parameters<typeof allocateAdminMatrixSeat>[1];
      idempotencyKey: string;
    }) => allocateAdminMatrixSeat(uuid, body, idempotencyKey),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_SEAT_MATRIX_QUERY_KEYS.all });
    },
  });

  const vacateMutation = useMutation({
    mutationFn: ({ uuid, idempotencyKey }: { uuid: string; idempotencyKey: string }) =>
      vacateAdminMatrixSeat(uuid, idempotencyKey),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_SEAT_MATRIX_QUERY_KEYS.all });
    },
  });

  const shiftMutation = useMutation({
    mutationFn: ({ uuid, shiftName, idempotencyKey }: { uuid: string; shiftName: string; idempotencyKey: string }) =>
      updateAdminMatrixSeatShift(uuid, { shiftName }, idempotencyKey),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_SEAT_MATRIX_QUERY_KEYS.all });
    },
  });

  const runStatusUpdate = (
    seat: AdminSeatMatrixSeatMatrixViewModel,
    backendStatus: string,
    onSuccessMsg: () => void,
    onDone: () => void,
  ) => {
    if (!seat.uuid || !UUID_PATTERN.test(seat.uuid)) {
      toast.error('Unable to resolve seat ID for status update.', { id: 'admin-seat-matrix-status-error' });
      return;
    }
    const idempotencyKey = statusKeyRef.current ?? (statusKeyRef.current = createIdempotencyKey());
    statusMutation.mutate(
      { uuid: seat.uuid, status: backendStatus, idempotencyKey },
      {
        onSuccess: () => {
          onSuccessMsg();
          onDone();
        },
        onError: (err) => {
          statusKeyRef.current = null;
          toast.error(err instanceof ApiResponseError ? err.message : 'Failed to update seat status', { id: 'admin-seat-matrix-status-error' });
        },
      },
    );
  };

  const allocateSeat = (selectedSeat: AdminSeatMatrixSeatMatrixViewModel, input: SeatAllocationInput, onDone: () => void) => {
    const studentName = input.student.trim();
    if (!studentName) {
      toast.error('Student name is required.', { id: 'admin-seat-matrix-allocate-invalid' });
      return;
    }
    if (!selectedSeat.uuid || !UUID_PATTERN.test(selectedSeat.uuid)) {
      toast.error('Unable to resolve seat ID for allocation.', { id: 'admin-seat-matrix-allocate-error' });
      return;
    }
    allocateMutation.mutate(
      {
        uuid: selectedSeat.uuid,
        body: {
          studentName,
          ...(input.smartId.trim() ? { smartId: input.smartId.trim() } : {}),
          ...(input.phone.trim() ? { phone: input.phone.trim() } : {}),
          ...(input.shift ? { shiftName: input.shift } : {}),
          ...(input.plan ? { planName: input.plan } : {}),
          ...(input.locker.trim() ? { lockerCode: input.locker.trim() } : {}),
          ...(input.expiry ? { expiryDate: input.expiry } : {}),
        },
        idempotencyKey: createIdempotencyKey(),
      },
      {
        onSuccess: () => {
          toast.success(`Seat S-${selectedSeat.id} successfully allocated to ${studentName}`, { id: 'admin-seat-matrix-allocate' });
          onDone();
        },
        onError: (err) => {
          toast.error(err instanceof ApiResponseError ? err.message : 'Failed to allocate seat', { id: 'admin-seat-matrix-allocate-error' });
        },
      },
    );
  };

  const vacateSeat = (selectedSeat: AdminSeatMatrixSeatMatrixViewModel, onDone: () => void) => {
    if (!selectedSeat.uuid || !UUID_PATTERN.test(selectedSeat.uuid)) {
      toast.error('Unable to resolve seat ID for vacate action.', { id: 'admin-seat-matrix-vacate-error' });
      return;
    }
    vacateMutation.mutate(
      { uuid: selectedSeat.uuid, idempotencyKey: createIdempotencyKey() },
      {
        onSuccess: () => {
          toast.success(`Seat S-${selectedSeat.id} vacated and marked available`, { id: 'admin-seat-matrix-vacate' });
          onDone();
        },
        onError: (err) => {
          toast.error(err instanceof ApiResponseError ? err.message : 'Failed to vacate seat', { id: 'admin-seat-matrix-vacate-error' });
        },
      },
    );
  };

  const toggleMaintenance = (selectedSeat: AdminSeatMatrixSeatMatrixViewModel, targetStatus: 'maintenance' | 'free', onDone: () => void) => {
    runStatusUpdate(
      selectedSeat,
      targetStatus === 'maintenance' ? 'MAINTENANCE' : 'FREE',
      () =>
        targetStatus === 'maintenance'
          ? toast.info(`Seat S-${selectedSeat.id} marked as under maintenance`, { id: 'admin-seat-matrix-maint' })
          : toast.success(`Seat S-${selectedSeat.id} maintenance resolved. Marked available`, { id: 'admin-seat-matrix-maint' }),
      onDone,
    );
  };

  const quickShiftChange = (selectedSeat: AdminSeatMatrixSeatMatrixViewModel, nextShift: string, onUpdated: (s: AdminSeatMatrixSeatMatrixViewModel) => void) => {
    if (!selectedSeat.uuid || !UUID_PATTERN.test(selectedSeat.uuid)) {
      toast.error('Unable to resolve seat ID for shift update.', { id: 'admin-seat-matrix-shift-error' });
      return;
    }
    shiftMutation.mutate(
      { uuid: selectedSeat.uuid, shiftName: nextShift, idempotencyKey: createIdempotencyKey() },
      {
        onSuccess: () => {
          toast.success(`Shift for Seat S-${selectedSeat.id} updated to ${nextShift}`, { id: 'admin-seat-matrix-shift-update' });
          onUpdated({ ...selectedSeat, shift: nextShift });
        },
        onError: (err) => {
          toast.error(err instanceof ApiResponseError ? err.message : 'Failed to update seat shift', { id: 'admin-seat-matrix-shift-error' });
        },
      },
    );
  };

  const bulkGenerateSeats = (newSeats: AdminSeatMatrixSeatMatrixViewModel[], targetBranchId: string | undefined) => {
    if (!targetBranchId) {
      toast.error('Select a branch before generating seats.', { id: 'admin-seat-matrix-bulk-error' });
      return;
    }
    void Promise.allSettled(
      newSeats.map((s) =>
        createAdminMatrixSeat(
          {
            branchId: targetBranchId,
            seatCode: String(s.id),
            ...(s.plan ? { zoneLabel: s.plan } : {}),
            status: s.status === 'maintenance' ? 'MAINTENANCE' : 'FREE',
          },
          createIdempotencyKey(),
        ),
      ),
    ).then((results) => {
      const okCount = results.filter((r) => r.status === 'fulfilled').length;
      if (okCount > 0) {
        void queryClient.invalidateQueries({ queryKey: ADMIN_SEAT_MATRIX_QUERY_KEYS.all });
        toast.success(`Created ${okCount} seat(s) in branch.`, { id: 'admin-seat-matrix-bulk-success' });
      } else {
        toast.error('Failed to create generated seats.', { id: 'admin-seat-matrix-bulk-error' });
      }
    });
  };

  return {
    allocateSeat,
    vacateSeat,
    toggleMaintenance,
    quickShiftChange,
    bulkGenerateSeats,
    isMutating:
      statusMutation.isPending || allocateMutation.isPending || vacateMutation.isPending || shiftMutation.isPending,
  };
}
