'use client';
// DATA FLOW: AdminLockersLockerMatrixPage -> useAdminLockersMatrixInventoryMutations -> admin_lockers_matrix_api -> backend.

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from '@/lib/toast';
import { ADMIN_LOCKERS_MATRIX_QUERY_KEYS } from '@/app/frontend_admin/admin_lockers/lockers_matrix/api/admin_lockers_matrix.query_keys';
import {
  bulkDeleteAdminLockersMatrix,
  bulkGenerateAdminLockersMatrix,
  createAdminLockerMatrix,
  saveAdminLockerPolicy,
} from '@/app/frontend_admin/admin_lockers/lockers_matrix/api/admin_lockers_matrix_api';
import { resolveAdminLockersMatrixErrorMessage } from '@/app/frontend_admin/admin_lockers/lockers_matrix/utils/resolveAdminLockersMatrixErrorMessage';
import { createIdempotencyKey } from '@/lib/api';

type BulkPayload = { branchId: string; prefix?: string; startNumber: number; endNumber: number; padWidth?: number; monthlyRentMinor?: number };
type PolicyPayload = { branchId?: string; monthlyRentMinor: number; securityDepositMinor: number; lostKeyFeeMinor: number; lateFeePerDayMinor: number; currency?: string };

export function useAdminLockersMatrixInventoryMutations() {
  const queryClient = useQueryClient();
  const intentKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const getIntentKey = (signature: string): string => {
    if (intentKeyRef.current?.signature !== signature) intentKeyRef.current = { signature, key: createIdempotencyKey() };
    return intentKeyRef.current.key;
  };
  const invalidate = () => {
    intentKeyRef.current = null;
    void queryClient.invalidateQueries({ queryKey: ADMIN_LOCKERS_MATRIX_QUERY_KEYS.all });
  };

  const createLockerMutation = useMutation({
    mutationFn: (v: { branchId: string; lockerCode: string; idempotencyKey: string }) => createAdminLockerMatrix({ branchId: v.branchId, lockerCode: v.lockerCode }, v.idempotencyKey),
    onSuccess: invalidate,
  });
  const bulkLockerMutation = useMutation({
    mutationFn: (v: { payload: BulkPayload; idempotencyKey: string }) => bulkGenerateAdminLockersMatrix(v.payload, v.idempotencyKey),
    onSuccess: invalidate,
  });
  const bulkDeleteLockerMutation = useMutation({
    mutationFn: (v: { payload: BulkPayload; idempotencyKey: string }) => bulkDeleteAdminLockersMatrix(v.payload, v.idempotencyKey),
    onSuccess: invalidate,
  });
  const policyMutation = useMutation({
    mutationFn: (v: { payload: Parameters<typeof saveAdminLockerPolicy>[0]; idempotencyKey: string }) => saveAdminLockerPolicy(v.payload, v.idempotencyKey),
    onSuccess: invalidate,
  });

  const createLocker = (branchId: string, lockerCode: string, onDone: () => void) => {
    const trimmedCode = lockerCode.trim().toUpperCase();
    if (!branchId || branchId.toUpperCase() === 'ALL') { toast.error('Select a specific branch before adding a locker.', { id: 'admin-lockers-create-error' }); return; }
    if (!trimmedCode) { toast.error('Locker code is required.', { id: 'admin-lockers-create-error' }); return; }
    createLockerMutation.mutate(
      { branchId, lockerCode: trimmedCode, idempotencyKey: getIntentKey(`CREATE:${branchId}:${trimmedCode}`) },
      {
        onSuccess: () => { toast.success(`Locker ${trimmedCode} added to branch matrix.`, { id: 'admin-lockers-create' }); onDone(); },
        onError: (err) => toast.error(resolveAdminLockersMatrixErrorMessage(err), { id: 'admin-lockers-create-error' }),
      },
    );
  };

  const bulkCreateLockers = (payload: BulkPayload, onDone: () => void) => {
    if (!payload.branchId || payload.branchId.toUpperCase() === 'ALL') { toast.error('Select a specific branch before generating lockers.', { id: 'admin-lockers-bulk-error' }); return; }
    const prefixClean = (payload.prefix ?? 'L-').trim().toUpperCase();
    const idempotencyKey = getIntentKey(JSON.stringify({ op: 'BULK', branchId: payload.branchId, prefixClean, startNumber: payload.startNumber, endNumber: payload.endNumber, padWidth: payload.padWidth ?? null, monthlyRentMinor: payload.monthlyRentMinor ?? null }));
    bulkLockerMutation.mutate(
      { payload: { ...payload, prefix: prefixClean }, idempotencyKey },
      {
        onSuccess: (res) => {
          const skipNote = res.skippedCodes.length > 0 ? ` (${res.skippedCodes.length} existing skipped)` : '';
          toast.success(`Generated ${res.totalCreated} locker(s)${skipNote}.`, { id: 'admin-lockers-bulk-success' });
          onDone();
        },
        onError: (err) => toast.error(resolveAdminLockersMatrixErrorMessage(err), { id: 'admin-lockers-bulk-error' }),
      },
    );
  };

  const bulkDeleteLockers = (payload: BulkPayload, onDone: () => void) => {
    if (!payload.branchId || payload.branchId.toUpperCase() === 'ALL') { toast.error('Select a specific branch before deleting lockers.', { id: 'admin-lockers-bulk-delete-error' }); return; }
    const prefixClean = (payload.prefix ?? 'L-').trim().toUpperCase();
    const idempotencyKey = getIntentKey(JSON.stringify({ op: 'BULK_DELETE', branchId: payload.branchId, prefixClean, startNumber: payload.startNumber, endNumber: payload.endNumber, padWidth: payload.padWidth ?? null }));
    bulkDeleteLockerMutation.mutate(
      { payload: { ...payload, prefix: prefixClean }, idempotencyKey },
      {
        onSuccess: (res) => {
          const skipNote = res.skippedCodes.length > 0 ? ` (${res.skippedCodes.length} occupied/maintenance skipped)` : '';
          toast.success(`Deleted ${res.totalDeleted} unoccupied locker(s)${skipNote}.`, { id: 'admin-lockers-bulk-delete-success' });
          onDone();
        },
        onError: (err) => toast.error(resolveAdminLockersMatrixErrorMessage(err), { id: 'admin-lockers-bulk-delete-error' }),
      },
    );
  };

  const savePolicy = async (payload: PolicyPayload, onDone?: () => void): Promise<boolean> => {
    try {
      await policyMutation.mutateAsync({ payload, idempotencyKey: getIntentKey(JSON.stringify({ op: 'POLICY', payload })) });
      toast.success('Locker rent & caution deposit settings saved successfully!', { id: 'admin-lockers-settings-saved' });
      onDone?.();
      return true;
    } catch (err) {
      toast.error(resolveAdminLockersMatrixErrorMessage(err), { id: 'admin-lockers-settings-error' });
      return false;
    }
  };

  return {
    createLocker, bulkCreateLockers, bulkDeleteLockers, savePolicy,
    isCreatingLocker: createLockerMutation.isPending,
    isBulkGeneratingLockers: bulkLockerMutation.isPending,
    isBulkDeletingLockers: bulkDeleteLockerMutation.isPending,
    isSavingPolicy: policyMutation.isPending,
  };
}
