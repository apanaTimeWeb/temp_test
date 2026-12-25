'use client';
// DATA FLOW: AdminLockersLockerMatrixPage -> useAdminLockersMatrixMutations -> admin_lockers_matrix_api -> backend.

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from '@/lib/toast';
import { ADMIN_LOCKERS_MATRIX_QUERY_KEYS } from '@/app/frontend_admin/admin_lockers/lockers_matrix/api/admin_lockers_matrix.query_keys';
import { deleteAdminLockerMatrix, updateAdminLockerMatrix } from '@/app/frontend_admin/admin_lockers/lockers_matrix/api/admin_lockers_matrix_api';
import { useAdminLockersMatrixInventoryMutations } from '@/app/frontend_admin/admin_lockers/lockers_matrix/hooks/useAdminLockersMatrixInventoryMutations';
import type { AdminLockersLockerMatrixViewModel } from '@/app/frontend_admin/admin_lockers/lockers_matrix/types/AdminLockersMatrixTypes';
import { resolveAdminLockersMatrixErrorMessage } from '@/app/frontend_admin/admin_lockers/lockers_matrix/utils/resolveAdminLockersMatrixErrorMessage';
import { createIdempotencyKey } from '@/lib/api';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;
const toLocalIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function useAdminLockersMatrixMutations() {
  const queryClient = useQueryClient();
  const intentKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const inventory = useAdminLockersMatrixInventoryMutations();

  const getKey = (sig: string) => (intentKeyRef.current?.signature === sig ? intentKeyRef.current.key : (intentKeyRef.current = { signature: sig, key: createIdempotencyKey() }).key);
  const invalidateAll = () => {
    intentKeyRef.current = null;
    void queryClient.invalidateQueries({ queryKey: ADMIN_LOCKERS_MATRIX_QUERY_KEYS.all });
    void queryClient.invalidateQueries({ queryKey: ['admin_seat_matrix'] });
    void queryClient.invalidateQueries({ queryKey: ['admin_dashboard_overview'] });
  };
  const validId = (l: AdminLockersLockerMatrixViewModel, errId: string) => {
    if (l.uuid && UUID_PATTERN.test(l.uuid)) return l.uuid;
    toast.error('Unable to resolve locker ID.', { id: errId });
    return null;
  };

  const mutation = useMutation({
    mutationFn: ({ uuid, patch, idempotencyKey }: { uuid: string; patch: Parameters<typeof updateAdminLockerMatrix>[1]; idempotencyKey: string }) =>
      updateAdminLockerMatrix(uuid, patch, idempotencyKey),
    onSuccess: invalidateAll,
  });
  const deleteMutation = useMutation({
    mutationFn: ({ uuid, idempotencyKey }: { uuid: string; idempotencyKey: string }) => deleteAdminLockerMatrix(uuid, idempotencyKey),
    onSuccess: invalidateAll,
  });

  const allocateLocker = (
    locker: AdminLockersLockerMatrixViewModel,
    data: { allottedMemberId?: string; student: string; smartId?: string; expiry?: string },
    onDone: () => void,
  ) => {
    const uuid = validId(locker, 'admin-lockers-allocate-error');
    if (!uuid) return;
    const patch = {
      status: 'OCCUPIED' as const,
      ...(data.allottedMemberId ? { allottedMemberId: data.allottedMemberId } : {}),
      studentName: data.student.trim(),
      ...(data.smartId?.trim() ? { smartId: data.smartId.trim() } : {}),
      allottedDate: toLocalIso(),
      ...(data.expiry ? { expiryDate: data.expiry } : {}),
    };
    mutation.mutate({ uuid, patch, idempotencyKey: getKey(JSON.stringify({ op: 'ALLOCATE', uuid, patch })) }, {
      onSuccess: () => { toast.success(`Locker #${locker.id} successfully allocated to ${data.student}. Key tag issued.`, { id: 'admin-lockers-allocate' }); onDone(); },
      onError: (err) => toast.error(resolveAdminLockersMatrixErrorMessage(err), { id: 'admin-lockers-allocate-error' }),
    });
  };

  const vacateLocker = (locker: AdminLockersLockerMatrixViewModel, onDone: () => void) => {
    const uuid = validId(locker, 'admin-lockers-vacate-error');
    if (!uuid) return;
    mutation.mutate({ uuid, patch: { status: 'FREE' }, idempotencyKey: getKey(`VACATE:${uuid}`) }, {
      onSuccess: () => { toast.success(`Locker #${locker.id} vacated and returned to free pool.`, { id: 'admin-lockers-vacate' }); onDone(); },
      onError: (err) => toast.error(resolveAdminLockersMatrixErrorMessage(err), { id: 'admin-lockers-vacate-error' }),
    });
  };

  const setMaintenanceStatus = (locker: AdminLockersLockerMatrixViewModel, isMaint: boolean, onDone: () => void) => {
    const uuid = validId(locker, 'admin-lockers-maintenance-error');
    if (!uuid) return;
    mutation.mutate({ uuid, patch: { status: isMaint ? 'MAINTENANCE' : 'FREE' }, idempotencyKey: getKey(`MAINTENANCE:${uuid}:${isMaint}`) }, {
      onSuccess: () => {
        toast.success(isMaint ? `Locker #${locker.id} marked under maintenance.` : `Locker #${locker.id} repaired and marked available for student allocation.`, { id: 'admin-lockers-maintenance' });
        onDone();
      },
      onError: (err) => toast.error(resolveAdminLockersMatrixErrorMessage(err), { id: 'admin-lockers-maintenance-error' }),
    });
  };

  const deleteLocker = (locker: AdminLockersLockerMatrixViewModel, onDone: () => void) => {
    const uuid = validId(locker, 'admin-lockers-delete-error');
    if (!uuid) return;
    deleteMutation.mutate({ uuid, idempotencyKey: getKey(`DELETE:${uuid}`) }, {
      onSuccess: () => { toast.success(`Locker #${locker.id} deleted.`, { id: 'admin-lockers-delete' }); onDone(); },
      onError: (err) => toast.error(resolveAdminLockersMatrixErrorMessage(err), { id: 'admin-lockers-delete-error' }),
    });
  };

  return { allocateLocker, vacateLocker, setMaintenanceStatus, deleteLocker, isDeletingLocker: deleteMutation.isPending, ...inventory };
}
