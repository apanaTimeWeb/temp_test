'use client';
// RESPONSIBILITY: Mutation hook with per-intent UUIDv4 Idempotency-Key reuse (Rule 83, U29-B08) for staff punch & leave actions.

import {
  createManagerStaffLeave,
  submitManagerStaffPunch,
} from '@/app/frontend_manager/manager_attendance/attendance_staff/api/manager_attendance_staff.api';
import { MANAGER_ATTENDANCE_STAFF_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_staff/api/manager_attendance_staff.query_keys';
import type {
  ManagerStaffAttendanceStatus,
  ManagerStaffLeaveType,
  ManagerStaffTenantScope,
} from '@/app/frontend_manager/manager_attendance/attendance_staff/constants/ManagerAttendanceStaffConstants';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { toast } from '@/lib/toast';

export interface PunchIntentPayload {
  readonly staffId: string;
  readonly attendanceDate: string;
  readonly action: 'CHECK_IN' | 'CHECK_OUT' | 'MARK';
  readonly status?: ManagerStaffAttendanceStatus;
  readonly shiftName?: string;
  readonly note?: string;
}

export interface LeaveIntentPayload {
  readonly staffId: string;
  readonly fromDate: string;
  readonly toDate: string;
  readonly leaveType: ManagerStaffLeaveType;
  readonly reason: string;
}

export function useManagerAttendanceStaffMutations(
  date: string,
  scope: ManagerStaffTenantScope,
) {
  const t = useTranslations('manager.manager_attendance_staff');
  const queryClient = useQueryClient();
  const punchKeysRef = useRef<Map<string, string>>(new Map());
  const leaveKeyRef = useRef<Map<string, string>>(new Map());

  const getPunchKey = (intentId: string): string => {
    const existing = punchKeysRef.current.get(intentId);
    if (existing) return existing;
    const fresh = createIdempotencyKey();
    punchKeysRef.current.set(intentId, fresh);
    return fresh;
  };

  const getLeaveKey = (intentId: string): string => {
    const existing = leaveKeyRef.current.get(intentId);
    if (existing) return existing;
    const fresh = createIdempotencyKey();
    leaveKeyRef.current.set(intentId, fresh);
    return fresh;
  };

  const punchMutation = useMutation({
    mutationFn: (payload: PunchIntentPayload) => {
      const intentId = `${payload.staffId}:${payload.attendanceDate}:${payload.action}:${payload.status ?? ''}`;
      return submitManagerStaffPunch(
        { ...payload, ...(scope.branchId ? { branchId: scope.branchId } : {}) },
        getPunchKey(intentId),
      );
    },
    onSuccess: async (_data, vars) => {
      const intentId = `${vars.staffId}:${vars.attendanceDate}:${vars.action}:${vars.status ?? ''}`;
      punchKeysRef.current.delete(intentId);
      await queryClient.invalidateQueries({
        queryKey: MANAGER_ATTENDANCE_STAFF_QUERY_KEYS.attendanceByDate(date, scope),
      });
      toast.success(t('toasts.punch_saved'), { id: 'mgr-staff-att-saved' });
    },
    onError: (err) => {
      toast.error(resolveSafeApiErrorMessage(err instanceof Error ? err.message : undefined, undefined, t('toasts.punch_error')), { id: 'mgr-staff-att-err' });
    },
  });

  const leaveMutation = useMutation({
    mutationFn: (payload: LeaveIntentPayload) => {
      const intentId = `${payload.staffId}:${payload.fromDate}:${payload.toDate}:${payload.leaveType}:${payload.reason}`;
      return createManagerStaffLeave(
        { ...payload, ...(scope.branchId ? { branchId: scope.branchId } : {}) },
        getLeaveKey(intentId),
      );
    },
    onSuccess: async (_data, vars) => {
      const intentId = `${vars.staffId}:${vars.fromDate}:${vars.toDate}:${vars.leaveType}:${vars.reason}`;
      leaveKeyRef.current.delete(intentId);
      await queryClient.invalidateQueries({
        queryKey: MANAGER_ATTENDANCE_STAFF_QUERY_KEYS.leaves(scope),
      });
      toast.success(t('toasts.leave_saved'), { id: 'mgr-staff-leave-saved' });
    },
    onError: (err) => {
      toast.error(resolveSafeApiErrorMessage(err instanceof Error ? err.message : undefined, undefined, t('toasts.leave_error')), { id: 'mgr-staff-leave-err' });
    },
  });

  return { punchMutation, leaveMutation };
}
