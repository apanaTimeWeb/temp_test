'use client';

import { ADMIN_SEAT_MATRIX_QUERY_KEYS } from '@/app/frontend_admin/admin_seats_shifts_lockers/seats_matrix/api/admin_seats_matrix.query_keys';
import {
  createAdminMatrixSeat,
  updateAdminSeatMatrixStatus,
} from '@/app/frontend_admin/admin_seats_shifts_lockers/seats_matrix/api/admin_seats_matrix_api';
import type { SeatAllocationInput } from '@/app/frontend_admin/admin_seats_shifts_lockers/seats_matrix/components/AdminSeatsMatrixSeatDetailModal';
import { generateFallbackSeatMatrix } from '@/app/frontend_admin/admin_seats_shifts_lockers/seats_matrix/hooks/useAdminSeatsMatrixSeatMatrix';
import type { AdminSeatMatrixSeatMatrixViewModel } from '@/app/frontend_admin/admin_seats_shifts_lockers/seats_matrix/types/AdminSeatsMatrixTypes';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useMemo } from 'react';
import { toast } from 'sonner';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;

export function useAdminSeatsMatrixMutations(isDemo: boolean) {
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => ADMIN_SEAT_MATRIX_QUERY_KEYS.list({ resource: 'seat-matrix', demo: isDemo }), [isDemo]);

  const statusMutation = useMutation({
    mutationFn: ({ uuid, status }: { uuid: string; status: string }) => updateAdminSeatMatrixStatus(uuid, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_SEAT_MATRIX_QUERY_KEYS.all });
    },
  });

  const updateSeatInCache = (updatedSeat: AdminSeatMatrixSeatMatrixViewModel) => {
    queryClient.setQueryData<AdminSeatMatrixSeatMatrixViewModel[]>(queryKey, (current) => {
      const list = current && current.length > 0 ? current : isDemo ? generateFallbackSeatMatrix() : [];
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
    const apply = () => {
      updateSeatInCache(nextSeat);
      onSuccessMsg();
      onDone();
    };
    if (!isDemo && seat.uuid && UUID_PATTERN.test(seat.uuid)) {
      statusMutation.mutate(
        { uuid: seat.uuid, status: backendStatus },
        {
          onSuccess: apply,
          onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to update seat status', { id: 'admin-seat-matrix-status-error' }),
        }
      );
      return;
    }
    apply();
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
      phone: input.phone.trim() || '9876543210',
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
    if (!isDemo) {
      if (!targetBranchId) { toast.error('Select a branch before generating seats.', { id: 'admin-seat-matrix-bulk-error' }); return; }
      void Promise.allSettled(newSeats.map((s) => createAdminMatrixSeat({ branchId: targetBranchId, seatCode: String(s.id) }))).then((results) => {
        const okCount = results.filter((r) => r.status === 'fulfilled').length;
        if (okCount > 0) {
          void queryClient.invalidateQueries({ queryKey });
          toast.success(`Created ${okCount} seat(s) in branch.`, { id: 'admin-seat-matrix-bulk-success' });
        } else {
          toast.error('Failed to create generated seats.', { id: 'admin-seat-matrix-bulk-error' });
        }
      });
      return;
    }
    queryClient.setQueryData<AdminSeatMatrixSeatMatrixViewModel[]>(queryKey, (current) => {
      const list = current && current.length > 0 ? current : generateFallbackSeatMatrix();
      const existingIds = new Set(list.map((s) => s.id));
      return [...list, ...newSeats.filter((s) => !existingIds.has(s.id))];
    });
  };

  return { allocateSeat, vacateSeat, toggleMaintenance, quickShiftChange, bulkGenerateSeats };
}
