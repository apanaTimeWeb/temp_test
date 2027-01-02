'use client';
// DATA FLOW: lockers_management page -> this hook (TanStack Query v5) -> lockers_management.api -> backend (<= 150L).

import {
  allotManagerLocker,
  createManagerLocker,
  fetchManagerLockerMemberOptions,
  fetchManagerLockerPolicy,
  fetchManagerLockers,
  releaseManagerLocker,
  reportManagerLockerLostKey,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/api/manager_lockers_management.api';
import {
  MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS,
  type LockersQueryScope,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/api/manager_lockers_management.query_keys';
import {
  nextLockerIdempotencyKey,
  resolveLockerErrorKey,
  resolveSafeLockerErrorMessage,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementFormatting';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { toast } from '@/lib/toast';

const EMPTY_LOCKERS: NonNullable<Awaited<ReturnType<typeof fetchManagerLockers>>['data']> = [];
const EMPTY_STUDENTS: NonNullable<Awaited<ReturnType<typeof fetchManagerLockerMemberOptions>>['data']> = [];
interface LockerReqError { status?: number; code?: string; message?: string }
const toMinorUnits = (amount: number): number => {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const [wholeRaw, fracRaw = ''] = amount.toFixed(2).split('.');
  return Number.parseInt(wholeRaw, 10) * 100 + Number.parseInt(fracRaw.padEnd(2, '0').slice(0, 2), 10);
};
const makeLockerErr = (status?: number, code?: string, serverMessage?: string) =>
  Object.assign(new Error(resolveSafeLockerErrorMessage(serverMessage, status, code, '') || code || 'LOCKER_REQ_FAILED'), { status, code, serverMessage });

export function useManagerLockersManagementData(libraryId?: string) {
  const tErrors = useTranslations('manager.manager_lockers.errors');
  const queryClient = useQueryClient();
  const scope = useMemo<LockersQueryScope>(() => {
    const u = getCurrentUser('manager');
    return { libraryId: libraryId ?? u?.libraryId ?? undefined, branchId: u?.branchId ?? undefined, userId: u?.id ?? undefined };
  }, [libraryId]);
  const assignKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const lostKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const vacateKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const createKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const policyQuery = useQuery({
    queryKey: MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.policy(scope),
    queryFn: async () => {
      const res = await fetchManagerLockerPolicy();
      if (!res.success) { logger.warn('Failed to load locker policy', { status: res.statusCode, code: res.errorCode }); return null; }
      return res.data;
    },
    staleTime: 60_000,
  });

  const query = useQuery({
    queryKey: MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.list(scope),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await fetchManagerLockers();
      if (!res.success) { logger.warn('Failed to load lockers', { status: res.statusCode, code: res.errorCode }); throw makeLockerErr(res.statusCode, res.errorCode, res.message); }
      return res.data;
    },
  });

  const membersQuery = useQuery({
    queryKey: MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.memberOptions(scope),
    queryFn: async () => {
      const res = await fetchManagerLockerMemberOptions();
      if (!res.success) { logger.warn('Failed to load assignable locker members', { status: res.statusCode, code: res.errorCode }); return EMPTY_STUDENTS; }
      return res.data;
    },
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!query.isError) return;
    const { status, code, serverMessage } = (query.error ?? {}) as LockerReqError & { serverMessage?: string };
    toast.error(resolveSafeLockerErrorMessage(serverMessage, status, code, tErrors(resolveLockerErrorKey(status, code))), { id: 'lockers-fetch-error' });
  }, [query.isError, query.error, tErrors]);

  const resolveLockerUuid = useCallback(
    (id: string) => (query.data ?? EMPTY_LOCKERS).find((l) => l.id === id || l.lockerId === id || l.backendId === id)?.backendId ?? id,
    [query.data],
  );
  const onMutError = (err: unknown, ctx: string, toastId: string) => {
    const { status, code, serverMessage } = (typeof err === 'object' && err !== null ? err : {}) as LockerReqError & { serverMessage?: string };
    logger.warn(ctx, { status, code });
    toast.error(resolveSafeLockerErrorMessage(serverMessage, status, code, tErrors(resolveLockerErrorKey(status, code))), { id: toastId });
  };
  const invalidate = () => { void queryClient.invalidateQueries({ queryKey: MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.all }); };

  const assignMutation = useMutation({
    mutationFn: async (v: { lockerId: string; studentId: string; keyNumber?: string; expiryDate?: string }) => {
      const body = { memberId: v.studentId, expiryDate: v.expiryDate || undefined, keyNumber: v.keyNumber || undefined };
      const res = await allotManagerLocker(resolveLockerUuid(v.lockerId), body, nextLockerIdempotencyKey(assignKeyRef, JSON.stringify({ id: v.lockerId, ...body }), createIdempotencyKey));
      if (!res.success) throw makeLockerErr(res.statusCode, res.errorCode, res.message);
      return res.data;
    },
    onSuccess: () => { assignKeyRef.current = null; invalidate(); },
    onError: (err, v) => onMutError(err, 'Failed to allot locker', `locker-assign-error-${v.lockerId}`),
  });

  const lostKeyMutation = useMutation({
    mutationFn: async (v: { lockerId: string; fineAmount: number; deductFromDeposit?: boolean; vacateNow?: boolean; notes?: string }) => {
      const fineMinor = toMinorUnits(Number(v.fineAmount || 0));
      const res = await reportManagerLockerLostKey(resolveLockerUuid(v.lockerId), fineMinor, nextLockerIdempotencyKey(lostKeyRef, JSON.stringify({ ...v, fineMinor }), createIdempotencyKey), { deductFromDeposit: v.deductFromDeposit, vacateNow: v.vacateNow, ...(v.notes ? { notes: v.notes } : {}) });
      if (!res.success) throw makeLockerErr(res.statusCode, res.errorCode, res.message);
      return res.data;
    },
    onSuccess: () => { lostKeyRef.current = null; invalidate(); },
    onError: (err, v) => onMutError(err, 'Failed to report lost locker key', `locker-lost-key-error-${v.lockerId}`),
  });

  const vacateMutation = useMutation({
    mutationFn: async (lockerId: string) => {
      const res = await releaseManagerLocker(resolveLockerUuid(lockerId), nextLockerIdempotencyKey(vacateKeyRef, lockerId, createIdempotencyKey));
      if (!res.success) throw makeLockerErr(res.statusCode, res.errorCode, res.message);
      return res.data;
    },
    onSuccess: () => { vacateKeyRef.current = null; invalidate(); },
    onError: (err, id) => onMutError(err, 'Failed to release locker', `locker-vacate-error-${id}`),
  });

  const createMutation = useMutation({
    mutationFn: async (v: { lockerCode: string; keyNumber?: string }) => {
      const res = await createManagerLocker(v, nextLockerIdempotencyKey(createKeyRef, JSON.stringify(v), createIdempotencyKey));
      if (!res.success) throw makeLockerErr(res.statusCode, res.errorCode, res.message);
      return res.data;
    },
    onSuccess: () => { createKeyRef.current = null; invalidate(); },
    onError: (err, v) => onMutError(err, 'Failed to create locker', `locker-add-error-${v.lockerCode}`),
  });

  /** Mutations propagate exact server errors instead of swallowing them to `false`. */
  const assignLocker = useCallback(async (lockerId: string, _name: string, studentId: string, keyNumber?: string, expiryDate?: string) => { await assignMutation.mutateAsync({ lockerId, studentId, keyNumber, expiryDate }); return true; }, [assignMutation]);
  const reportLostKey = useCallback(async (lockerId: string, fineAmount: number, vacateNow = false, deductFromDeposit = true, notes?: string) => { await lostKeyMutation.mutateAsync({ lockerId, fineAmount, vacateNow, deductFromDeposit, notes }); return true; }, [lostKeyMutation]);
  const vacateLocker = useCallback(async (lockerId: string) => { await vacateMutation.mutateAsync(lockerId); return true; }, [vacateMutation]);
  const createLocker = useCallback(async (lockerCode: string, keyNumber?: string) => { await createMutation.mutateAsync({ lockerCode, keyNumber }); return true; }, [createMutation]);

  return { lockers: query.data ?? EMPTY_LOCKERS, assignableStudents: membersQuery.data ?? EMPTY_STUDENTS, policy: policyQuery.data ?? null, isLoading: query.isPending, isError: query.isError, refetch: query.refetch, assignLocker, reportLostKey, vacateLocker, createLocker };
}
