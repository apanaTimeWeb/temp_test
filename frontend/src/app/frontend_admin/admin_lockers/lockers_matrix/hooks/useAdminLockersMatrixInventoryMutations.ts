'use client';
// DATA FLOW: AdminLockersLockerMatrixPage -> useAdminLockersMatrixInventoryMutations -> admin_lockers_matrix_api -> backend.

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from '@/lib/toast';
import { ADMIN_LOCKERS_MATRIX_QUERY_KEYS } from '@/app/frontend_admin/admin_lockers/lockers_matrix/api/admin_lockers_matrix.query_keys';
import {
  bulkGenerateAdminLockersMatrix,
  createAdminLockerMatrix,
  saveAdminLockerPolicy,
} from '@/app/frontend_admin/admin_lockers/lockers_matrix/api/admin_lockers_matrix_api';
import { resolveAdminLockersMatrixErrorMessage } from '@/app/frontend_admin/admin_lockers/lockers_matrix/utils/resolveAdminLockersMatrixErrorMessage';
import { createIdempotencyKey } from '@/lib/api';

export function useAdminLockersMatrixInventoryMutations() {
  const queryClient = useQueryClient();
  const intentKeyRef = useRef<{ signature: string; key: string } | null>(null);

  const getIntentKey = (signature: string): string => {
    if (intentKeyRef.current?.signature !== signature) {
      intentKeyRef.current = { signature, key: createIdempotencyKey() };
    }
    return intentKeyRef.current.key;
  };

  const createLockerMutation = useMutation({
    mutationFn: ({
      branchId,
      lockerCode,
      idempotencyKey,
    }: {
      branchId: string;
      lockerCode: string;
      idempotencyKey: string;
    }) => createAdminLockerMatrix({ branchId, lockerCode }, idempotencyKey),
    onSuccess: () => {
      intentKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_LOCKERS_MATRIX_QUERY_KEYS.all });
    },
  });

  const bulkLockerMutation = useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: { branchId: string; prefix?: string; startNumber: number; endNumber: number; padWidth?: number };
      idempotencyKey: string;
    }) => bulkGenerateAdminLockersMatrix(payload, idempotencyKey),
    onSuccess: () => {
      intentKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_LOCKERS_MATRIX_QUERY_KEYS.all });
    },
  });

  const policyMutation = useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: Parameters<typeof saveAdminLockerPolicy>[0];
      idempotencyKey: string;
    }) => saveAdminLockerPolicy(payload, idempotencyKey),
    onSuccess: () => {
      intentKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: ADMIN_LOCKERS_MATRIX_QUERY_KEYS.all });
    },
  });

  const createLocker = (branchId: string, lockerCode: string, onDone: () => void) => {
    const trimmedCode = lockerCode.trim().toUpperCase();
    if (!branchId || branchId.toUpperCase() === 'ALL') {
      toast.error('Select a specific branch before adding a locker.', { id: 'admin-lockers-create-error' });
      return;
    }
    if (!trimmedCode) {
      toast.error('Locker code is required.', { id: 'admin-lockers-create-error' });
      return;
    }
    const idempotencyKey = getIntentKey(`CREATE:${branchId}:${trimmedCode}`);
    createLockerMutation.mutate(
      { branchId, lockerCode: trimmedCode, idempotencyKey },
      {
        onSuccess: () => {
          toast.success(`Locker ${trimmedCode} added to branch matrix.`, { id: 'admin-lockers-create' });
          onDone();
        },
        onError: (err) => toast.error(resolveAdminLockersMatrixErrorMessage(err), { id: 'admin-lockers-create-error' }),
      },
    );
  };

  const bulkCreateLockers = (
    payload: { branchId: string; prefix?: string; startNumber: number; endNumber: number; padWidth?: number },
    onDone: () => void,
  ) => {
    if (!payload.branchId || payload.branchId.toUpperCase() === 'ALL') {
      toast.error('Select a specific branch before generating lockers.', { id: 'admin-lockers-bulk-error' });
      return;
    }
    const prefixClean = (payload.prefix ?? 'L-').trim().toUpperCase();
    const idempotencyKey = getIntentKey(
      JSON.stringify({
        op: 'BULK',
        branchId: payload.branchId,
        prefixClean,
        startNumber: payload.startNumber,
        endNumber: payload.endNumber,
        padWidth: payload.padWidth ?? null,
      }),
    );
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

  const savePolicy = (
    payload: {
      branchId?: string;
      monthlyRentMinor: number;
      securityDepositMinor: number;
      lostKeyFeeMinor: number;
      lateFeePerDayMinor: number;
      currency?: string;
    },
    onDone?: () => void,
  ) => {
    const idempotencyKey = getIntentKey(JSON.stringify({ op: 'POLICY', payload }));
    policyMutation.mutate(
      { payload, idempotencyKey },
      {
        onSuccess: () => {
          toast.success('Locker rent & caution deposit settings saved successfully!', { id: 'admin-lockers-settings-saved' });
          onDone?.();
        },
        onError: (err) => toast.error(resolveAdminLockersMatrixErrorMessage(err), { id: 'admin-lockers-settings-error' }),
      },
    );
  };

  return {
    createLocker,
    bulkCreateLockers,
    savePolicy,
    isCreatingLocker: createLockerMutation.isPending,
    isBulkGeneratingLockers: bulkLockerMutation.isPending,
    isSavingPolicy: policyMutation.isPending,
  };
}
