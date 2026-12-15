'use client';
// DATA FLOW: lockers_management page -> this hook (TanStack Query v5) -> lockers_management.api -> backend; reconciles locker mutations authoritatively.

import {
  allotManagerLocker,
  createManagerLocker,
  fetchManagerLockerMemberOptions,
  fetchManagerLockers,
  releaseManagerLocker,
  reportManagerLockerLostKey,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/api/manager_lockers_management.api';
import { MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/api/manager_lockers_management.query_keys';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';

export function useManagerLockersManagementData(libraryId?: string) {
  const queryClient = useQueryClient();
  const listKey = MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.list(libraryId);
  const assignKeyRef = useRef<string | null>(null);
  const lostKeyRef = useRef<string | null>(null);
  const vacateKeyRef = useRef<string | null>(null);
  const createKeyRef = useRef<string | null>(null);

  const query = useQuery({
    queryKey: listKey,
    queryFn: async () => {
      const res = await fetchManagerLockers();
      if (!res.success) throw new Error(res.message || 'Failed to load lockers');
      return res.data;
    },
    placeholderData: keepPreviousData,
  });

  const membersQuery = useQuery({
    queryKey: MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.memberOptions(libraryId),
    queryFn: async () => {
      const res = await fetchManagerLockerMemberOptions();
      if (!res.success) return [];
      return res.data;
    },
    staleTime: 30_000,
  });

  useEffect(() => {
    if (query.isError && query.error) {
      toast.error(query.error instanceof Error ? query.error.message : 'Failed to load lockers', { id: 'lockers-fetch-error' });
    }
  }, [query.isError, query.error]);

  const resolveLockerUuid = useCallback(
    (lockerId: string) => {
      const target = (query.data ?? []).find(
        (l) => l.id === lockerId || l.lockerId === lockerId || l.backendId === lockerId,
      );
      return target?.backendId ?? lockerId;
    },
    [query.data],
  );

  const assignMutation = useMutation({
    mutationFn: async (vars: { lockerId: string; studentId: string; keyNumber?: string; expiryDate?: string }) => {
      const resolvedId = resolveLockerUuid(vars.lockerId);
      const key = assignKeyRef.current ?? createIdempotencyKey();
      assignKeyRef.current = key;
      const res = await allotManagerLocker(
        resolvedId,
        {
          memberId: vars.studentId,
          expiryDate: vars.expiryDate || undefined,
          keyNumber: vars.keyNumber || undefined,
        },
        key,
      );
      if (!res.success) throw new Error(res.message || `Failed to allot locker #${vars.lockerId}`);
      return res.data;
    },
    onSuccess: () => {
      assignKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.all });
    },
    onError: (err, vars) => { toast.error(err instanceof Error ? err.message : `Failed to allot locker #${vars.lockerId}`, { id: `locker-assign-error-${vars.lockerId}` }); },
  });

  const lostKeyMutation = useMutation({
    mutationFn: async (vars: { lockerId: string; fineAmount: number; deductFromDeposit?: boolean; vacateNow?: boolean }) => {
      const resolvedId = resolveLockerUuid(vars.lockerId);
      const key = lostKeyRef.current ?? createIdempotencyKey();
      lostKeyRef.current = key;
      const res = await reportManagerLockerLostKey(
        resolvedId,
        Math.max(0, Math.round(Number(vars.fineAmount || 0) * 100)),
        key,
        {
          deductFromDeposit: vars.deductFromDeposit,
          vacateNow: vars.vacateNow,
        },
      );
      if (!res.success) throw new Error(res.message || `Failed to report lost key for locker #${vars.lockerId}`);
      return res.data;
    },
    onSuccess: () => { lostKeyRef.current = null; void queryClient.invalidateQueries({ queryKey: MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.all }); },
    onError: (err, vars) => { toast.error(err instanceof Error ? err.message : `Failed to report lost key for locker #${vars.lockerId}`, { id: `locker-lost-key-error-${vars.lockerId}` }); },
  });

  const vacateMutation = useMutation({
    mutationFn: async (lockerId: string) => {
      const resolvedId = resolveLockerUuid(lockerId);
      const key = vacateKeyRef.current ?? createIdempotencyKey();
      vacateKeyRef.current = key;
      const res = await releaseManagerLocker(resolvedId, key);
      if (!res.success) throw new Error(res.message || `Failed to release locker #${lockerId}`);
      return res.data;
    },
    onSuccess: () => { vacateKeyRef.current = null; void queryClient.invalidateQueries({ queryKey: MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.all }); },
    onError: (err, lockerId) => { toast.error(err instanceof Error ? err.message : `Failed to release locker #${lockerId}`, { id: `locker-vacate-error-${lockerId}` }); },
  });

  const createMutation = useMutation({
    mutationFn: async (vars: { lockerCode: string; keyNumber?: string }) => {
      const key = createKeyRef.current ?? createIdempotencyKey();
      createKeyRef.current = key;
      const res = await createManagerLocker({ lockerCode: vars.lockerCode, keyNumber: vars.keyNumber }, key);
      if (!res.success) throw new Error(res.message || `Failed to create locker ${vars.lockerCode}`);
      return res.data;
    },
    onSuccess: () => { createKeyRef.current = null; void queryClient.invalidateQueries({ queryKey: MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.all }); },
    onError: (err, vars) => { toast.error(err instanceof Error ? err.message : `Failed to create locker ${vars.lockerCode}`, { id: `locker-add-error-${vars.lockerCode}` }); },
  });

  const assignLocker = useCallback(async (lockerId: string, _studentName: string, studentId: string, keyNumber?: string, expiryDate?: string) => {
    try { assignKeyRef.current = createIdempotencyKey(); await assignMutation.mutateAsync({ lockerId, studentId, keyNumber, expiryDate }); return true; } catch { return false; }
  }, [assignMutation]);

  const reportLostKey = useCallback(async (lockerId: string, fineAmount: number, vacateNow = false, deductFromDeposit = true) => {
    try { lostKeyRef.current = createIdempotencyKey(); await lostKeyMutation.mutateAsync({ lockerId, fineAmount, vacateNow, deductFromDeposit }); return true; } catch { return false; }
  }, [lostKeyMutation]);

  const vacateLocker = useCallback(async (lockerId: string) => {
    try { vacateKeyRef.current = createIdempotencyKey(); await vacateMutation.mutateAsync(lockerId); return true; } catch { return false; }
  }, [vacateMutation]);

  const createLocker = useCallback(async (lockerCode: string, keyNumber?: string) => {
    try { createKeyRef.current = createIdempotencyKey(); await createMutation.mutateAsync({ lockerCode, keyNumber }); return true; } catch { return false; }
  }, [createMutation]);

  return {
    lockers: query.data ?? [],
    assignableStudents: membersQuery.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
    assignLocker,
    reportLostKey,
    vacateLocker,
    createLocker,
  };
}
