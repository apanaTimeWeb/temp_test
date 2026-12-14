'use client';
// DATA FLOW: lockers_management page -> this hook (TanStack Query v5) -> lockers_management.api -> backend; reconciles locker mutations authoritatively.

import { allotManagerLocker, fetchManagerLockers, releaseManagerLocker, reportManagerLockerLostKey } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/api/manager_lockers_management.api';
import { MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/api/manager_lockers_management.query_keys';
import type { ManagerLockersManagementSampleLocker as Locker } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/types/ManagerLockersManagementTypes';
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

  const query = useQuery({
    queryKey: listKey,
    queryFn: async () => {
      const res = await fetchManagerLockers();
      if (!res.success) throw new Error(res.message || 'Failed to load lockers');
      return res.data;
    },
    placeholderData: keepPreviousData,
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
    mutationFn: async (vars: { lockerId: string; studentId: string; expiryDate?: string }) => {
      const resolvedId = resolveLockerUuid(vars.lockerId);
      const key = assignKeyRef.current ?? createIdempotencyKey();
      assignKeyRef.current = key;
      const res = await allotManagerLocker(resolvedId, { memberId: vars.studentId || resolvedId, expiryDate: vars.expiryDate || undefined }, key);
      if (!res.success) throw new Error(res.message || `Failed to allot locker #${vars.lockerId}`);
      return res.data;
    },
    onSuccess: () => { assignKeyRef.current = null; void queryClient.invalidateQueries({ queryKey: MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.all }); },
    onError: (err, vars) => { toast.error(err instanceof Error ? err.message : `Failed to allot locker #${vars.lockerId}`, { id: `locker-assign-error-${vars.lockerId}` }); },
  });

  const lostKeyMutation = useMutation({
    mutationFn: async (vars: { lockerId: string; fineAmount: number }) => {
      const resolvedId = resolveLockerUuid(vars.lockerId);
      const key = lostKeyRef.current ?? createIdempotencyKey();
      lostKeyRef.current = key;
      const res = await reportManagerLockerLostKey(resolvedId, Math.max(0, Math.round(Number(vars.fineAmount || 0) * 100)), key);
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

  const assignLocker = useCallback(async (lockerId: string, _studentName: string, studentId: string, _keyNumber?: string, expiryDate?: string) => {
    try { assignKeyRef.current = createIdempotencyKey(); await assignMutation.mutateAsync({ lockerId, studentId, expiryDate }); return true; } catch { return false; }
  }, [assignMutation]);

  const reportLostKey = useCallback(async (lockerId: string, fineAmount: number, _vacateNow: boolean) => {
    try { lostKeyRef.current = createIdempotencyKey(); await lostKeyMutation.mutateAsync({ lockerId, fineAmount }); return true; } catch { return false; }
  }, [lostKeyMutation]);

  const vacateLocker = useCallback(async (lockerId: string) => {
    try { vacateKeyRef.current = createIdempotencyKey(); await vacateMutation.mutateAsync(lockerId); return true; } catch { return false; }
  }, [vacateMutation]);

  const addLocalLocker = useCallback((newLocker: Locker) => {
    queryClient.setQueryData<Locker[]>(listKey, (prev) => [newLocker, ...(prev ?? [])]);
  }, [listKey, queryClient]);

  return { lockers: query.data ?? [], isLoading: query.isPending, isError: query.isError, refetch: query.refetch, assignLocker, reportLostKey, vacateLocker, addLocalLocker };
}
