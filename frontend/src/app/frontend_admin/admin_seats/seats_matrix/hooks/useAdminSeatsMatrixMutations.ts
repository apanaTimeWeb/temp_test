'use client';

import { ADMIN_SEAT_MATRIX_QUERY_KEYS } from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix.query_keys';
import {
  createAdminMatrixSeat,
  updateAdminSeatMatrixStatus,
} from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix_api';
import type { SeatAllocationInput } from '@/app/frontend_admin/admin_seats/seats_matrix/components/AdminSeatsMatrixSeatDetailModal';
import type { AdminSeatMatrixSeatMatrixViewModel } from '@/app/frontend_admin/admin_seats/seats_matrix/types/AdminSeatsMatrixTypes';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useMemo, useRef } from 'react';
import { toast } from 'sonner';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;

export function useAdminSeatsMatrixMutations() {
  const queryClient = useQueryClient();
  const { selectedBranchId } = useAdminBranch();
  const statusKeyRef = useRef<string | null>(null);
  const queryKey = useMemo(
    () => ADMIN_SEAT_MATRIX_QUERY_KEYS.list({ branchId: selectedBranchId }, { resource: 'seat-matrix' }),
    [selectedBranchId],
  );

  const statusMutation = useMutation({
    mutationFn: ({ uuid, status, idempotencyKey }: { uuid: string; status: string; idempotencyKey: string }) =>
      updateAdminSeatMatrixStatus(uuid, status, idempotencyKey),
    onSuccess: () => {
      statusKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_SEAT_MATRIX_QUERY_KEYS.all });
    },
  });

  const updateSeatInCache = (updatedSeat: AdminSeatMatrixSeatMatrixViewModel) => {
    queryClient.setQueryData<AdminSeatMatrixSeatMatrixViewModel[]>(queryKey, (current) => {
      const list = current ?? [];
      return list.map((s) => (s.id === updatedSeat.id ? updatedSeat : s));
    });
  };

  const runStatusUpdate = (
    seat: AdminSeatMatrixSeatMatrixViewModel,
    backendStatus: string,
    nextSeat: AdminSeatMatrixSeatMatrixViewModel,
    onSuccessMsg: () => void,
    onDone: () => void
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
          updateSeatInCache(nextSeat);
          onSuccessMsg();
          onDone();
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to update seat status', { id: 'admin-seat-matrix-status-error' }),
      }
    );
  };

  const allocateSeat = (selectedSeat: AdminSeatMatrixSeatMatrixViewModel, input: SeatAllocationInput, onDone: () => void) => {
    const studentName = input.student.trim();
    if (!studentName) {
      toast.error('Student name is required.', { id: 'admin-seat-matrix-allocate-invalid' });
      return;
    }
    const nextSeat: AdminSeatMatrixSeatMatrixViewModel = {
      ...selectedSeat,
      status: 'occupied',
      student: studentName,
      smartId: input.smartId.trim() || `SL-${selectedSeat.id}`,
      phone: input.phone.trim() || undefined,
      shift: input.shift,
      plan: input.plan,
      locker: input.locker.trim() || undefined,
      validFrom: format(new Date(), 'yyyy-MM-dd'),
      expiry: input.expiry,
    };
    runStatusUpdate(selectedSeat, 'OCCUPIED', nextSeat, () => toast.success(`Seat S-${selectedSeat.id} successfully allocated to ${studentName}`, { id: 'admin-seat-matrix-allocate' }), onDone);
  };

  const vacateSeat = (selectedSeat: AdminSeatMatrixSeatMatrixViewModel, onDone: () => void) => {
    const nextSeat: AdminSeatMatrixSeatMatrixViewModel = {
      ...selectedSeat, status: 'free', student: undefined, smartId: undefined, phone: undefined, shift: undefined, plan: undefined, locker: undefined, validFrom: undefined, expiry: undefined,
    };
    runStatusUpdate(selectedSeat, 'FREE', nextSeat, () => toast.success(`Seat S-${selectedSeat.id} vacated and marked available`, { id: 'admin-seat-matrix-vacate' }), onDone);
  };

  const toggleMaintenance = (selectedSeat: AdminSeatMatrixSeatMatrixViewModel, targetStatus: 'maintenance' | 'free', onDone: () => void) => {
    const nextSeat: AdminSeatMatrixSeatMatrixViewModel = {
      ...selectedSeat, status: targetStatus, student: targetStatus === 'free' ? undefined : selectedSeat.student,
    };
    runStatusUpdate(
      selectedSeat,
      targetStatus === 'maintenance' ? 'MAINTENANCE' : 'FREE',
      nextSeat,
      () => targetStatus === 'maintenance'
        ? toast.info(`Seat S-${selectedSeat.id} marked as under maintenance`, { id: 'admin-seat-matrix-maint' })
        : toast.success(`Seat S-${selectedSeat.id} maintenance resolved. Marked available`, { id: 'admin-seat-matrix-maint' }),
      onDone
    );
  };

  const quickShiftChange = (selectedSeat: AdminSeatMatrixSeatMatrixViewModel, nextShift: string, onUpdated: (s: AdminSeatMatrixSeatMatrixViewModel) => void) => {
    const updatedSeat: AdminSeatMatrixSeatMatrixViewModel = { ...selectedSeat, shift: nextShift };
    updateSeatInCache(updatedSeat);
    toast.success(`Shift for Seat S-${selectedSeat.id} updated to ${nextShift}`, { id: 'admin-seat-matrix-shift-update' });
    onUpdated(updatedSeat);
  };

  const bulkGenerateSeats = (newSeats: AdminSeatMatrixSeatMatrixViewModel[], targetBranchId: string | undefined) => {
    if (!targetBranchId) { toast.error('Select a branch before generating seats.', { id: 'admin-seat-matrix-bulk-error' }); return; }
    void Promise.allSettled(
      newSeats.map((s) =>
        createAdminMatrixSeat({ branchId: targetBranchId, seatCode: String(s.id) }, createIdempotencyKey()),
      ),
    ).then((results) => {
      const okCount = results.filter((r) => r.status === 'fulfilled').length;
      if (okCount > 0) {
        void queryClient.invalidateQueries({ queryKey });
        toast.success(`Created ${okCount} seat(s) in branch.`, { id: 'admin-seat-matrix-bulk-success' });
      } else {
        toast.error('Failed to create generated seats.', { id: 'admin-seat-matrix-bulk-error' });
      }
    });
  };

  return { allocateSeat, vacateSeat, toggleMaintenance, quickShiftChange, bulkGenerateSeats };
}
