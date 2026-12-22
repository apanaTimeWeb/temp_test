'use client';
// RESPONSIBILITY: Single and bulk daily attendance mutations with pure UUIDv4 Idempotency-Keys and chunking (<=200).

import {
  bulkMarkManagerDailyAttendance,
  markManagerDailyAttendance,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/api/manager_attendance_daily.api';
import { MANAGER_ATTENDANCE_DAILY_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_daily/api/manager_attendance_daily.query_keys';
import {
  DAILY_VALID_BACKEND_STATUSES,
  MANAGER_ATTENDANCE_DAILY_LIMITS,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/constants/ManagerAttendanceDailyConstants';
import { useManagerAttendanceDailyExport } from '@/app/frontend_manager/manager_attendance/attendance_daily/hooks/useManagerAttendanceDailyExport';
import type {
  ManagerAttendanceDailyTenantScope,
  Student,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';
import {
  resolveDailyAttendanceErrorMessage,
  type DailyAttendanceErrorKey,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/utils/ManagerAttendanceDailyErrorHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

const VALID_STATUS_SET = new Set<string>(DAILY_VALID_BACKEND_STATUSES);

export function useManagerAttendanceDailyMutations(
  date: string,
  students: Student[],
  scope: ManagerAttendanceDailyTenantScope,
) {
  const tUi = useTranslations('manager.manager_attendance.ui');
  const tErrors = useTranslations('manager.manager_attendance.errors');
  const queryClient = useQueryClient();
  const { exportServerCsv, isExportingCsv } = useManagerAttendanceDailyExport(date, scope);

  const saveKeyRef = useRef<{ tag: string; key: string } | null>(null);
  const markKeyRef = useRef<{ keyTag: string; key: string } | null>(null);
  const errMsg = useCallback(
    (err: unknown) => resolveDailyAttendanceErrorMessage(err, (k: DailyAttendanceErrorKey) => tErrors(k)),
    [tErrors],
  );

  const singleMarkMutation = useMutation({
    mutationFn: async (vars: { memberId: string; status: string; inTime?: string; outTime?: string; isOverstay?: boolean }) => {
      const tag = JSON.stringify({ ...vars, date });
      if (!markKeyRef.current || markKeyRef.current.keyTag !== tag) {
        markKeyRef.current = { keyTag: tag, key: createIdempotencyKey() };
      }
      const res = await markManagerDailyAttendance(
        {
          memberId: vars.memberId,
          date,
          status: vars.status,
          ...(vars.inTime !== undefined ? { inTime: vars.inTime } : {}),
          ...(vars.outTime !== undefined ? { outTime: vars.outTime } : {}),
          ...(vars.isOverstay !== undefined ? { isOverstay: vars.isOverstay } : {}),
        },
        markKeyRef.current.key,
      );
      if (!res.success) throw res;
      return res.data;
    },
    onSuccess: async () => {
      markKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_ATTENDANCE_DAILY_QUERY_KEYS.all(scope) });
    },
    onError: (err) => toast.error(errMsg(err), { id: 'attendance-daily-mark-error' }),
  });

  const markStudentSingle = useCallback(async (vars: { memberId: string; status: string; inTime?: string; outTime?: string; isOverstay?: boolean }) => {
    try { await singleMarkMutation.mutateAsync(vars); return true; } catch { return false; }
  }, [singleMarkMutation]);

  const bulkSaveMutation = useMutation({
    mutationFn: async (records: unknown[]) => {
      const chunk = records.slice(0, MANAGER_ATTENDANCE_DAILY_LIMITS.BULK_MAX);
      const tag = JSON.stringify(chunk);
      if (!saveKeyRef.current || saveKeyRef.current.tag !== tag) {
        saveKeyRef.current = { tag, key: createIdempotencyKey() };
      }
      const res = await bulkMarkManagerDailyAttendance(chunk, saveKeyRef.current.key);
      if (!res.success) throw res;
      return res.data;
    },
    onSuccess: async () => {
      saveKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_ATTENDANCE_DAILY_QUERY_KEYS.all(scope) });
    },
    onError: (err) => toast.error(errMsg(err), { id: 'attendance-daily-save-error' }),
  });

  const evictOverstay = useCallback(async (student: Student) => {
    const nowTime = new Date().toTimeString().slice(0, 5);
    try {
      await singleMarkMutation.mutateAsync({ memberId: student.id, status: 'CHECKED_OUT', outTime: nowTime, isOverstay: false });
      toast.success(tUi('toast_overstay_evicted', { name: student.name, time: nowTime }), { id: `attendance-overstay-alert-${student.id}` });
      return true;
    } catch { return false; }
  }, [singleMarkMutation, tUi]);

  const updateTurnoverRecord = useCallback(async (student: Student, action: 'vacated' | 'flag_overstay' | 'fake_checkout') => {
    const nowTime = new Date().toTimeString().slice(0, 5);
    const payload = action === 'vacated'
      ? { memberId: student.id, status: 'CHECKED_OUT', outTime: student.outTime && student.outTime !== '—' ? student.outTime : nowTime, isOverstay: false }
      : action === 'flag_overstay'
        ? { memberId: student.id, status: 'OVERSTAY', isOverstay: true, overstayFineMinor: 5000 }
        : { memberId: student.id, status: 'PRESENT', outTime: '', isOverstay: false };
    try { await singleMarkMutation.mutateAsync(payload); return true; } catch { return false; }
  }, [singleMarkMutation]);

  const saveAttendance = useCallback(async (dateLabel: string, markedCount: number) => {
    const records = students
      .map((s) => ({
        memberId: s.id, date,
        status: String(s.status || '').toUpperCase().replace(/\s+/g, '_'),
        ...(s.inTime && s.inTime !== '—' ? { inTime: s.inTime.slice(0, MANAGER_ATTENDANCE_DAILY_LIMITS.TIME_MAX) } : {}),
        ...(s.outTime && s.outTime !== '—' ? { outTime: s.outTime.slice(0, MANAGER_ATTENDANCE_DAILY_LIMITS.TIME_MAX) } : {}),
      }))
      .filter((r) => VALID_STATUS_SET.has(r.status));
    if (records.length === 0) {
      toast.info(tUi('toast_save_empty'), { id: 'attendance-daily-save-empty' });
      return;
    }
    if (records.length > MANAGER_ATTENDANCE_DAILY_LIMITS.BULK_MAX) {
      toast.warning(tUi('toast_bulk_limit', { max: MANAGER_ATTENDANCE_DAILY_LIMITS.BULK_MAX }), { id: 'attendance-daily-bulk-limit' });
    }
    try {
      await bulkSaveMutation.mutateAsync(records);
      toast.success(tUi('toast_save_success', { date: dateLabel, count: markedCount }), { id: 'attendance-daily-save' });
    } catch { /* handled */ }
  }, [bulkSaveMutation, date, students, tUi]);

  return {
    evictOverstay, updateTurnoverRecord, saveAttendance, exportServerCsv, markStudentSingle,
    isSaving: bulkSaveMutation.isPending,
    isMarking: singleMarkMutation.isPending,
    isExportingCsv,
  };
}
