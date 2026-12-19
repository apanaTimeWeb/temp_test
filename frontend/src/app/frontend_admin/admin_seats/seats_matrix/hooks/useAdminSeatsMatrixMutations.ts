'use client';
// RESPONSIBILITY: Seat allocate/vacate mutation orchestration composing status/shift/bulk hooks.

import { ADMIN_SEAT_MATRIX_QUERY_KEYS } from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix.query_keys';
import {
  allocateAdminMatrixSeat,
  vacateAdminMatrixSeat,
} from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix_api';
import type { SeatAllocationInput } from '@/app/frontend_admin/admin_seats/seats_matrix/components/AdminSeatsMatrixSeatDetailModal';
import { ADMIN_SEATS_MATRIX_UUID_PATTERN } from '@/app/frontend_admin/admin_seats/seats_matrix/constants/admin_seats_matrix.constants';
import { useAdminSeatsMatrixStatusMutations } from '@/app/frontend_admin/admin_seats/seats_matrix/hooks/useAdminSeatsMatrixStatusMutations';
import type { AdminSeatMatrixSeatMatrixViewModel } from '@/app/frontend_admin/admin_seats/seats_matrix/types/AdminSeatsMatrixTypes';
import { resolveAdminSeatsMatrixErrorMessage } from '@/app/frontend_admin/admin_seats/seats_matrix/utils/resolveAdminSeatsMatrixErrorMessage';
import { createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from 'sonner';

export function useAdminSeatsMatrixMutations() {
  const queryClient = useQueryClient();
  const allocateKeyRef = useRef<string | null>(null);
  const vacateKeyRef = useRef<string | null>(null);
  const { toggleMaintenance, quickShiftChange, bulkGenerateSeats, isStatusMutating } =
    useAdminSeatsMatrixStatusMutations();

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
      allocateKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_SEAT_MATRIX_QUERY_KEYS.all });
    },
  });

  const vacateMutation = useMutation({
    mutationFn: ({ uuid, idempotencyKey }: { uuid: string; idempotencyKey: string }) =>
      vacateAdminMatrixSeat(uuid, idempotencyKey),
    onSuccess: () => {
      vacateKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_SEAT_MATRIX_QUERY_KEYS.all });
    },
  });

  const allocateSeat = (
    selectedSeat: AdminSeatMatrixSeatMatrixViewModel,
    input: SeatAllocationInput,
    onDone: () => void,
  ) => {
    const studentName = input.student.trim();
    if (!studentName) {
      toast.error('Student name is required.', { id: 'admin-seat-matrix-allocate-invalid' });
      return;
    }
    if (!selectedSeat.uuid || !ADMIN_SEATS_MATRIX_UUID_PATTERN.test(selectedSeat.uuid)) {
      toast.error('Unable to resolve seat ID for allocation.', { id: 'admin-seat-matrix-allocate-error' });
      return;
    }
    const idempotencyKey = allocateKeyRef.current ?? (allocateKeyRef.current = createIdempotencyKey());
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
        idempotencyKey,
      },
      {
        onSuccess: () => {
          toast.success(`Seat S-${selectedSeat.id} successfully allocated to ${studentName}`, {
            id: 'admin-seat-matrix-allocate',
          });
          onDone();
        },
        onError: (err) => {
          allocateKeyRef.current = null;
          toast.error(resolveAdminSeatsMatrixErrorMessage(err), { id: 'admin-seat-matrix-allocate-error' });
        },
      },
    );
  };

  const vacateSeat = (selectedSeat: AdminSeatMatrixSeatMatrixViewModel, onDone: () => void) => {
    if (!selectedSeat.uuid || !ADMIN_SEATS_MATRIX_UUID_PATTERN.test(selectedSeat.uuid)) {
      toast.error('Unable to resolve seat ID for vacate action.', { id: 'admin-seat-matrix-vacate-error' });
      return;
    }
    const idempotencyKey = vacateKeyRef.current ?? (vacateKeyRef.current = createIdempotencyKey());
    vacateMutation.mutate(
      { uuid: selectedSeat.uuid, idempotencyKey },
      {
        onSuccess: () => {
          toast.success(`Seat S-${selectedSeat.id} vacated and marked available`, {
            id: 'admin-seat-matrix-vacate',
          });
          onDone();
        },
        onError: (err) => {
          vacateKeyRef.current = null;
          toast.error(resolveAdminSeatsMatrixErrorMessage(err), { id: 'admin-seat-matrix-vacate-error' });
        },
      },
    );
  };

  return {
    allocateSeat,
    vacateSeat,
    toggleMaintenance,
    quickShiftChange,
    bulkGenerateSeats,
    isMutating: allocateMutation.isPending || vacateMutation.isPending || isStatusMutating,
  };
}
