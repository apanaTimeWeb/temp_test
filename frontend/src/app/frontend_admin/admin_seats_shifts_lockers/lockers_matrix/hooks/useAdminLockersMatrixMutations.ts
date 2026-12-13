'use client';

import { ADMIN_LOCKERS_MATRIX_QUERY_KEYS } from '@/app/frontend_admin/admin_seats_shifts_lockers/lockers_matrix/api/admin_lockers_matrix.query_keys';
import { updateAdminLockerMatrix } from '@/app/frontend_admin/admin_seats_shifts_lockers/lockers_matrix/api/admin_lockers_matrix_api';
import type { AdminLockersLockerMatrixViewModel } from '@/app/frontend_admin/admin_seats_shifts_lockers/lockers_matrix/types/AdminLockersMatrixTypes';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { toast } from 'sonner';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;

export function useAdminLockersMatrixMutations() {
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => ADMIN_LOCKERS_MATRIX_QUERY_KEYS.list({ resource: 'locker-matrix' }), []);

  const mutation = useMutation({
    mutationFn: ({ uuid, patch }: { uuid: string; patch: Parameters<typeof updateAdminLockerMatrix>[1] }) =>
      updateAdminLockerMatrix(uuid, patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_LOCKERS_MATRIX_QUERY_KEYS.all });
    },
  });

  const allocateLocker = (
    selectedLocker: AdminLockersLockerMatrixViewModel,
    allocData: { student: string; smartId?: string; phone?: string; shift?: string; expiry?: string; fee?: number },
    onDone: () => void
  ) => {
    const targetId = selectedLocker.id;
    const today = new Date().toISOString().slice(0, 10);
    const applyLocal = () => {
      queryClient.setQueryData<AdminLockersLockerMatrixViewModel[]>(queryKey, (prev) =>
        prev?.map((l) =>
          l.id === targetId
            ? {
                ...l,
                status: 'occupied',
                student: allocData.student,
                smartId: allocData.smartId || `SL-${targetId}`,
                phone: allocData.phone,
                shift: allocData.shift || 'Full Day Dedicated',
                expiry: allocData.expiry || '2026-06-30',
                allottedByManager: 'Admin Operations',
                allottedDate: today,
              }
            : l
        )
      );
      toast.success(`Locker #${targetId} successfully allocated to ${allocData.student}. Key tag issued.`, { id: 'admin-lockers-allocate' });
      onDone();
    };
    if (!selectedLocker.uuid || !UUID_PATTERN.test(selectedLocker.uuid)) {
      toast.error('Unable to resolve locker ID for allocation.', { id: 'admin-lockers-allocate-error' });
      return;
    }
    mutation.mutate(
      {
        uuid: selectedLocker.uuid,
        patch: { status: 'OCCUPIED', allottedByManager: 'Admin Operations', allottedDate: today, expiryDate: allocData.expiry || '2026-06-30' },
      },
      {
        onSuccess: applyLocal,
        onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to allocate locker', { id: 'admin-lockers-allocate-error' }),
      }
    );
  };

  const vacateLocker = (selectedLocker: AdminLockersLockerMatrixViewModel, onDone: () => void) => {
    const targetId = selectedLocker.id;
    const applyLocal = () => {
      queryClient.setQueryData<AdminLockersLockerMatrixViewModel[]>(queryKey, (prev) =>
        prev?.map((l) =>
          l.id === targetId
            ? { ...l, status: 'free', student: undefined, smartId: undefined, phone: undefined, shift: undefined, expiry: undefined, allottedByManager: undefined, allottedDate: undefined }
            : l
        )
      );
      toast.success(`Locker #${targetId} vacated and returned to free pool.`, { id: 'admin-lockers-vacate' });
      onDone();
    };
    if (!selectedLocker.uuid || !UUID_PATTERN.test(selectedLocker.uuid)) {
      toast.error('Unable to resolve locker ID to vacate.', { id: 'admin-lockers-vacate-error' });
      return;
    }
    mutation.mutate(
      { uuid: selectedLocker.uuid, patch: { status: 'FREE' } },
      {
        onSuccess: applyLocal,
        onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to vacate locker', { id: 'admin-lockers-vacate-error' }),
      }
    );
  };

  const setMaintenanceStatus = (selectedLocker: AdminLockersLockerMatrixViewModel, isMaintenance: boolean, onDone: () => void) => {
    const targetId = selectedLocker.id;
    const applyLocal = () => {
      queryClient.setQueryData<AdminLockersLockerMatrixViewModel[]>(queryKey, (prev) =>
        prev?.map((l) => (l.id === targetId ? { ...l, status: isMaintenance ? 'maintenance' : 'free', student: isMaintenance ? undefined : l.student } : l))
      );
      toast.success(
        isMaintenance ? `Locker #${targetId} marked under maintenance.` : `Locker #${targetId} repaired and marked available for student allocation.`,
        { id: 'admin-lockers-maintenance' }
      );
      onDone();
    };
    if (!selectedLocker.uuid || !UUID_PATTERN.test(selectedLocker.uuid)) {
      toast.error('Unable to resolve locker ID for maintenance update.', { id: 'admin-lockers-maintenance-error' });
      return;
    }
    mutation.mutate(
      { uuid: selectedLocker.uuid, patch: { status: isMaintenance ? 'MAINTENANCE' : 'FREE' } },
      {
        onSuccess: applyLocal,
        onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to update locker maintenance status', { id: 'admin-lockers-maintenance-error' }),
      }
    );
  };

  return { allocateLocker, vacateLocker, setMaintenanceStatus };
}
