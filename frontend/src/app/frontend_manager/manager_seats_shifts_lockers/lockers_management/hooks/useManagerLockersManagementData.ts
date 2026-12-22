'use client';
// DATA FLOW: lockers_management page -> this hook (TanStack Query v5) -> lockers_management.api -> backend; retry-safe mutations.

import {
  allotManagerLocker,
  createManagerLocker,
  fetchManagerLockerMemberOptions,
  fetchManagerLockerPolicy,
  fetchManagerLockers,
  releaseManagerLocker,
  reportManagerLockerLostKey,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/api/manager_lockers_management.api';
import { MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/api/manager_lockers_management.query_keys';
import {
  nextLockerIdempotencyKey,
  resolveLockerErrorKey,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementFormatting';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';

const EMPTY_LOCKERS: NonNullable<Awaited<ReturnType<typeof fetchManagerLockers>>['data']> = [];
const EMPTY_STUDENTS: NonNullable<Awaited<ReturnType<typeof fetchManagerLockerMemberOptions>>['data']> = [];
interface LockerReqError { status?: number; code?: string }
const makeLockerErr = (status?: number, code?: string) => Object.assign(new Error(code ?? 'LOCKER_REQ_FAILED'), { status, code });

export function useManagerLockersManagementData(libraryId?: string) {
  const tErrors = useTranslations('manager.manager_lockers.errors');
  const queryClient = useQueryClient();
  const listKey = MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.list(libraryId);
  const assignKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const lostKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const vacateKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const createKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const policyQuery = useQuery({
    queryKey: MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.policy(libraryId),
    queryFn: async () => {
      const res = await fetchManagerLockerPolicy();
      if (!res.success) {
        logger.warn('Failed to load locker policy', { status: res.statusCode, code: res.errorCode });
        return null;
      }
      return res.data;
    },
    staleTime: 60_000,
  });

  const query = useQuery({
    queryKey: listKey,
    queryFn: async () => {
      const res = await fetchManagerLockers();
      if (!res.success) {
        logger.warn('Failed to load lockers', { status: res.statusCode, code: res.errorCode });
        throw makeLockerErr(res.statusCode, res.errorCode);
      }
      return res.data;
    },
  });

  const membersQuery = useQuery({
    queryKey: MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.memberOptions(libraryId),
    queryFn: async () => {
      const res = await fetchManagerLockerMemberOptions();
      return res.success ? res.data : EMPTY_STUDENTS;
    },
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!query.isError) return;
    const { status, code } = (query.error ?? {}) as LockerReqError;
    toast.error(tErrors(resolveLockerErrorKey(status, code)), { id: 'lockers-fetch-error' });
  }, [query.isError, query.error, tErrors]);

  const resolveLockerUuid = useCallback(
    (lockerId: string) => {
      const target = (query.data ?? EMPTY_LOCKERS).find((l) => l.id === lockerId || l.lockerId === lockerId || l.backendId === lockerId);
      return target?.backendId ?? lockerId;
    },
    [query.data],
  );

  const onMutError = (err: unknown, context: string, toastId: string) => {
    const { status, code } = (typeof err === 'object' && err !== null ? err : {}) as LockerReqError;
    logger.warn(context, { status, code });
    toast.error(tErrors(resolveLockerErrorKey(status, code)), { id: toastId });
  };

  const assignMutation = useMutation({
    mutationFn: async (vars: { lockerId: string; studentId: string; keyNumber?: string; expiryDate?: string }) => {
      const body = { memberId: vars.studentId, expiryDate: vars.expiryDate || undefined, keyNumber: vars.keyNumber || undefined };
      const res = await allotManagerLocker(resolveLockerUuid(vars.lockerId), body, nextLockerIdempotencyKey(assignKeyRef, JSON.stringify({ id: vars.lockerId, ...body }), createIdempotencyKey));
      if (!res.success) throw makeLockerErr(res.statusCode, res.errorCode);
      return res.data;
    },
    onSuccess: () => { assignKeyRef.current = null; void queryClient.invalidateQueries({ queryKey: MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.all }); },
    onError: (err, vars) => onMutError(err, 'Failed to allot locker', `locker-assign-error-${vars.lockerId}`),
  });

  const lostKeyMutation = useMutation({
    mutationFn: async (vars: { lockerId: string; fineAmount: number; deductFromDeposit?: boolean; vacateNow?: boolean }) => {
      const fineMinor = Math.max(0, Math.round(Number(vars.fineAmount || 0) * 100));
      const res = await reportManagerLockerLostKey(resolveLockerUuid(vars.lockerId), fineMinor, nextLockerIdempotencyKey(lostKeyRef, JSON.stringify({ ...vars, fineMinor }), createIdempotencyKey), { deductFromDeposit: vars.deductFromDeposit, vacateNow: vars.vacateNow });
      if (!res.success) throw makeLockerErr(res.statusCode, res.errorCode);
      return res.data;
    },
    onSuccess: () => { lostKeyRef.current = null; void queryClient.invalidateQueries({ queryKey: MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.all }); },
    onError: (err, vars) => onMutError(err, 'Failed to report lost locker key', `locker-lost-key-error-${vars.lockerId}`),
  });

  const vacateMutation = useMutation({
    mutationFn: async (lockerId: string) => {
      const res = await releaseManagerLocker(resolveLockerUuid(lockerId), nextLockerIdempotencyKey(vacateKeyRef, lockerId, createIdempotencyKey));
      if (!res.success) throw makeLockerErr(res.statusCode, res.errorCode);
      return res.data;
    },
    onSuccess: () => { vacateKeyRef.current = null; void queryClient.invalidateQueries({ queryKey: MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.all }); },
    onError: (err, lockerId) => onMutError(err, 'Failed to release locker', `locker-vacate-error-${lockerId}`),
  });

  const createMutation = useMutation({
    mutationFn: async (vars: { lockerCode: string; keyNumber?: string }) => {
      const res = await createManagerLocker({ lockerCode: vars.lockerCode, keyNumber: vars.keyNumber }, nextLockerIdempotencyKey(createKeyRef, JSON.stringify(vars), createIdempotencyKey));
      if (!res.success) throw makeLockerErr(res.statusCode, res.errorCode);
      return res.data;
    },
    onSuccess: () => { createKeyRef.current = null; void queryClient.invalidateQueries({ queryKey: MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.all }); },
    onError: (err, vars) => onMutError(err, 'Failed to create locker', `locker-add-error-${vars.lockerCode}`),
  });

  const assignLocker = useCallback(async (lockerId: string, _studentName: string, studentId: string, keyNumber?: string, expiryDate?: string) =>
    assignMutation.mutateAsync({ lockerId, studentId, keyNumber, expiryDate }).then(() => true).catch(() => false), [assignMutation]);
  const reportLostKey = useCallback(async (lockerId: string, fineAmount: number, vacateNow = false, deductFromDeposit = true) =>
    lostKeyMutation.mutateAsync({ lockerId, fineAmount, vacateNow, deductFromDeposit }).then(() => true).catch(() => false), [lostKeyMutation]);
  const vacateLocker = useCallback(async (lockerId: string) =>
    vacateMutation.mutateAsync(lockerId).then(() => true).catch(() => false), [vacateMutation]);
  const createLocker = useCallback(async (lockerCode: string, keyNumber?: string) =>
    createMutation.mutateAsync({ lockerCode, keyNumber }).then(() => true).catch(() => false), [createMutation]);

  return {
    lockers: query.data ?? EMPTY_LOCKERS,
    assignableStudents: membersQuery.data ?? EMPTY_STUDENTS,
    policy: policyQuery.data ?? null,
    isLoading: query.isPending, isError: query.isError, refetch: query.refetch,
    assignLocker, reportLostKey, vacateLocker, createLocker,
  };
}
