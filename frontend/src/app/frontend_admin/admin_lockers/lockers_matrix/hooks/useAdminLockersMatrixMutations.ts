'use client';
// DATA FLOW: AdminLockersLockerMatrixPage -> useAdminLockersMatrixMutations -> admin_lockers_matrix_api -> backend.

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from 'sonner';
import { ADMIN_LOCKERS_MATRIX_QUERY_KEYS } from '@/app/frontend_admin/admin_lockers/lockers_matrix/api/admin_lockers_matrix.query_keys';
import { updateAdminLockerMatrix } from '@/app/frontend_admin/admin_lockers/lockers_matrix/api/admin_lockers_matrix_api';
import { useAdminLockersMatrixInventoryMutations } from '@/app/frontend_admin/admin_lockers/lockers_matrix/hooks/useAdminLockersMatrixInventoryMutations';
import type { AdminLockersLockerMatrixViewModel } from '@/app/frontend_admin/admin_lockers/lockers_matrix/types/AdminLockersMatrixTypes';
import { createIdempotencyKey } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;

function toLocalCalendarIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function useAdminLockersMatrixMutations() {
  const queryClient = useQueryClient();
  const intentKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const inventory = useAdminLockersMatrixInventoryMutations();

  const getIntentKey = (signature: string): string => {
    if (intentKeyRef.current?.signature !== signature) {
      intentKeyRef.current = { signature, key: createIdempotencyKey() };
    }
    return intentKeyRef.current.key;
  };

  const mutation = useMutation({
    mutationFn: ({
      uuid,
      patch,
      idempotencyKey,
    }: {
      uuid: string;
      patch: Parameters<typeof updateAdminLockerMatrix>[1];
      idempotencyKey: string;
    }) => updateAdminLockerMatrix(uuid, patch, idempotencyKey),
    onSuccess: () => {
      intentKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_LOCKERS_MATRIX_QUERY_KEYS.all });
    },
  });

  const allocateLocker = (
    selectedLocker: AdminLockersLockerMatrixViewModel,
    allocData: { student: string; smartId?: string; phone?: string; shift?: string; expiry?: string; fee?: number },
    onDone: () => void,
  ) => {
    const targetId = selectedLocker.id;
    const today = toLocalCalendarIsoDate();
    if (!selectedLocker.uuid || !UUID_PATTERN.test(selectedLocker.uuid)) {
      toast.error('Unable to resolve locker ID for allocation.', { id: 'admin-lockers-allocate-error' });
      return;
    }
    const idempotencyKey = getIntentKey(`ALLOCATE:${selectedLocker.uuid}:${allocData.student}:${allocData.smartId ?? ''}`);
    mutation.mutate(
      {
        uuid: selectedLocker.uuid,
        patch: {
          status: 'OCCUPIED',
          studentName: allocData.student.trim(),
          ...(allocData.smartId?.trim() ? { smartId: allocData.smartId.trim() } : {}),
          allottedDate: today,
          ...(allocData.expiry ? { expiryDate: allocData.expiry } : {}),
        },
        idempotencyKey,
      },
      {
        onSuccess: () => {
          toast.success(`Locker #${targetId} successfully allocated to ${allocData.student}. Key tag issued.`, { id: 'admin-lockers-allocate' });
          onDone();
        },
        onError: (err) => toast.error(err instanceof ApiResponseError ? err.message : 'Failed to allocate locker', { id: 'admin-lockers-allocate-error' }),
      },
    );
  };

  const vacateLocker = (selectedLocker: AdminLockersLockerMatrixViewModel, onDone: () => void) => {
    const targetId = selectedLocker.id;
    if (!selectedLocker.uuid || !UUID_PATTERN.test(selectedLocker.uuid)) {
      toast.error('Unable to resolve locker ID to vacate.', { id: 'admin-lockers-vacate-error' });
      return;
    }
    const idempotencyKey = getIntentKey(`VACATE:${selectedLocker.uuid}`);
    mutation.mutate(
      { uuid: selectedLocker.uuid, patch: { status: 'FREE' }, idempotencyKey },
      {
        onSuccess: () => {
          toast.success(`Locker #${targetId} vacated and returned to free pool.`, { id: 'admin-lockers-vacate' });
          onDone();
        },
        onError: (err) => toast.error(err instanceof ApiResponseError ? err.message : 'Failed to vacate locker', { id: 'admin-lockers-vacate-error' }),
      },
    );
  };

  const setMaintenanceStatus = (selectedLocker: AdminLockersLockerMatrixViewModel, isMaintenance: boolean, onDone: () => void) => {
    const targetId = selectedLocker.id;
    if (!selectedLocker.uuid || !UUID_PATTERN.test(selectedLocker.uuid)) {
      toast.error('Unable to resolve locker ID for maintenance update.', { id: 'admin-lockers-maintenance-error' });
      return;
    }
    const idempotencyKey = getIntentKey(`MAINTENANCE:${selectedLocker.uuid}:${String(isMaintenance)}`);
    mutation.mutate(
      { uuid: selectedLocker.uuid, patch: { status: isMaintenance ? 'MAINTENANCE' : 'FREE' }, idempotencyKey },
      {
        onSuccess: () => {
          toast.success(
            isMaintenance ? `Locker #${targetId} marked under maintenance.` : `Locker #${targetId} repaired and marked available for student allocation.`,
            { id: 'admin-lockers-maintenance' },
          );
          onDone();
        },
        onError: (err) => toast.error(err instanceof ApiResponseError ? err.message : 'Failed to update locker maintenance status', { id: 'admin-lockers-maintenance-error' }),
      },
    );
  };

  return {
    allocateLocker,
    vacateLocker,
    setMaintenanceStatus,
    ...inventory,
  };
}
