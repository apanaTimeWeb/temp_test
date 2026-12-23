'use client';
// RESPONSIBILITY: Seat status, shift update, and bulk seat generation mutations with safe error handling.

import { ADMIN_SEAT_MATRIX_QUERY_KEYS } from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix.query_keys';
import {
  createAdminMatrixSeat,
  updateAdminMatrixSeatShift,
  updateAdminSeatMatrixStatus,
} from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix_api';
import { ADMIN_SEATS_MATRIX_UUID_PATTERN } from '@/app/frontend_admin/admin_seats/seats_matrix/constants/admin_seats_matrix.constants';
import type { AdminSeatMatrixSeatMatrixViewModel } from '@/app/frontend_admin/admin_seats/seats_matrix/types/AdminSeatsMatrixTypes';
import { resolveAdminSeatsMatrixErrorMessage } from '@/app/frontend_admin/admin_seats/seats_matrix/utils/resolveAdminSeatsMatrixErrorMessage';
import { createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from '@/lib/toast';

type FingerprintedKey = { sig: string; key: string } | null;

function resolveIdempotencyKey(ref: { current: FingerprintedKey }, sig: string): string {
  if (ref.current?.sig !== sig) ref.current = { sig, key: createIdempotencyKey() };
  return ref.current.key;
}

export function useAdminSeatsMatrixStatusMutations() {
  const queryClient = useQueryClient();
  const statusKeyRef = useRef<FingerprintedKey>(null);
  const shiftKeyRef = useRef<FingerprintedKey>(null);

  const statusMutation = useMutation({
    mutationFn: ({ uuid, status, idempotencyKey }: { uuid: string; status: string; idempotencyKey: string }) =>
      updateAdminSeatMatrixStatus(uuid, status, idempotencyKey),
    onSuccess: () => {
      statusKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_SEAT_MATRIX_QUERY_KEYS.all });
    },
  });

  const shiftMutation = useMutation({
    mutationFn: ({ uuid, shiftName, idempotencyKey }: { uuid: string; shiftName: string; idempotencyKey: string }) =>
      updateAdminMatrixSeatShift(uuid, { shiftName }, idempotencyKey),
    onSuccess: () => {
      shiftKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_SEAT_MATRIX_QUERY_KEYS.all });
    },
  });

  const toggleMaintenance = (
    selectedSeat: AdminSeatMatrixSeatMatrixViewModel,
    targetStatus: 'maintenance' | 'free',
    onDone: () => void,
  ) => {
    if (!selectedSeat.uuid || !ADMIN_SEATS_MATRIX_UUID_PATTERN.test(selectedSeat.uuid)) {
      toast.error('Unable to resolve seat ID for status update.', { id: 'admin-seat-matrix-status-error' });
      return;
    }
    const status = targetStatus === 'maintenance' ? 'MAINTENANCE' : 'FREE';
    const idempotencyKey = resolveIdempotencyKey(
      statusKeyRef,
      JSON.stringify({ op: 'STATUS', uuid: selectedSeat.uuid, status }),
    );
    statusMutation.mutate(
      { uuid: selectedSeat.uuid, status, idempotencyKey },
      {
        onSuccess: () => {
          if (targetStatus === 'maintenance') {
            toast.info(`Seat S-${selectedSeat.id} marked as under maintenance`, { id: 'admin-seat-matrix-maint' });
          } else {
            toast.success(`Seat S-${selectedSeat.id} maintenance resolved. Marked available`, { id: 'admin-seat-matrix-maint' });
          }
          onDone();
        },
        onError: (err) => {
          toast.error(resolveAdminSeatsMatrixErrorMessage(err), { id: 'admin-seat-matrix-status-error' });
        },
      },
    );
  };

  const quickShiftChange = (
    selectedSeat: AdminSeatMatrixSeatMatrixViewModel,
    nextShift: string,
    onUpdated: (s: AdminSeatMatrixSeatMatrixViewModel) => void,
  ) => {
    if (!selectedSeat.uuid || !ADMIN_SEATS_MATRIX_UUID_PATTERN.test(selectedSeat.uuid)) {
      toast.error('Unable to resolve seat ID for shift update.', { id: 'admin-seat-matrix-shift-error' });
      return;
    }
    const idempotencyKey = resolveIdempotencyKey(
      shiftKeyRef,
      JSON.stringify({ op: 'SHIFT', uuid: selectedSeat.uuid, shiftName: nextShift }),
    );
    shiftMutation.mutate(
      { uuid: selectedSeat.uuid, shiftName: nextShift, idempotencyKey },
      {
        onSuccess: () => {
          toast.success(`Shift for Seat S-${selectedSeat.id} updated to ${nextShift}`, { id: 'admin-seat-matrix-shift-update' });
          onUpdated({ ...selectedSeat, shift: nextShift });
        },
        onError: (err) => {
          toast.error(resolveAdminSeatsMatrixErrorMessage(err), { id: 'admin-seat-matrix-shift-error' });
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
      const rejected = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
      if (okCount > 0) {
        void queryClient.invalidateQueries({ queryKey: ADMIN_SEAT_MATRIX_QUERY_KEYS.all });
        toast.success(`Created ${okCount} seat(s) in branch.`, { id: 'admin-seat-matrix-bulk-success' });
      }
      if (rejected.length > 0) {
        toast.error(resolveAdminSeatsMatrixErrorMessage(rejected[0]?.reason), { id: 'admin-seat-matrix-bulk-error' });
      }
    });
  };

  return {
    toggleMaintenance,
    quickShiftChange,
    bulkGenerateSeats,
    isStatusMutating: statusMutation.isPending || shiftMutation.isPending,
  };
}
