'use client';
// RESPONSIBILITY: Single and chunked bulk daily attendance mutations with per-member UUIDv4 Idempotency-Keys (<=200/batch).

import { bulkMarkManagerDailyAttendance, markManagerDailyAttendance } from '@/app/frontend_manager/manager_attendance/attendance_daily/api/manager_attendance_daily.api';
import { MANAGER_ATTENDANCE_DAILY_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_daily/api/manager_attendance_daily.query_keys';
import { DAILY_VALID_BACKEND_STATUSES, MANAGER_ATTENDANCE_DAILY_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_daily/constants/ManagerAttendanceDailyConstants';
import { useManagerAttendanceDailyExport } from '@/app/frontend_manager/manager_attendance/attendance_daily/hooks/useManagerAttendanceDailyExport';
import type { ManagerAttendanceDailyTenantScope, Student } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';
import { resolveDailyAttendanceErrorMessage, type DailyAttendanceErrorKey } from '@/app/frontend_manager/manager_attendance/attendance_daily/utils/ManagerAttendanceDailyErrorHelpers';
import { formatTenantBusinessTime } from '@/app/frontend_manager/manager_attendance/attendance_daily/utils/ManagerAttendanceDailyMapping';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from '@/lib/toast';

const VALID_STATUS_SET = new Set<string>(DAILY_VALID_BACKEND_STATUSES);

interface SingleMarkVars {
  memberId: string;
  status: string;
  inTime?: string;
  outTime?: string;
  isOverstay?: boolean;
  applyOverstayFine?: boolean;
}

export function useManagerAttendanceDailyMutations(
  date: string,
  students: Student[],
  scope: ManagerAttendanceDailyTenantScope,
  businessTime?: string,
) {
  const tUi = useTranslations('manager.manager_attendance.ui');
  const tErrors = useTranslations('manager.manager_attendance.errors');
  const queryClient = useQueryClient();
  const { exportServerCsv, isExportingCsv } = useManagerAttendanceDailyExport(date, scope);
  const saveKeysRef = useRef<Map<string, { tag: string; key: string }>>(new Map());
  const markKeysRef = useRef<Map<string, { keyTag: string; key: string }>>(new Map());
  const currentTime = useCallback(() => businessTime || formatTenantBusinessTime(), [businessTime]);
  const errMsg = useCallback(
    (err: unknown) => resolveDailyAttendanceErrorMessage(err, (k: DailyAttendanceErrorKey) => tErrors(k)),
    [tErrors],
  );

  const singleMarkMutation = useMutation({
    mutationFn: async (vars: SingleMarkVars) => {
      const slot = `${vars.memberId}:${vars.status}`;
      const tag = JSON.stringify({ ...vars, date });
      const cached = markKeysRef.current.get(slot);
      const idemKey = cached && cached.keyTag === tag ? cached.key : createIdempotencyKey();
      markKeysRef.current.set(slot, { keyTag: tag, key: idemKey });
      const res = await markManagerDailyAttendance(
        {
          memberId: vars.memberId,
          date,
          status: vars.status,
          ...(vars.inTime !== undefined ? { inTime: vars.inTime } : {}),
          ...(vars.outTime !== undefined ? { outTime: vars.outTime } : {}),
          ...(vars.isOverstay !== undefined ? { isOverstay: vars.isOverstay } : {}),
          ...(vars.applyOverstayFine !== undefined ? { applyOverstayFine: vars.applyOverstayFine } : {}),
        },
        idemKey,
      );
      if (!res.success) throw res;
      return { slot, data: res.data };
    },
    onSuccess: async ({ slot }) => {
      markKeysRef.current.delete(slot);
      await queryClient.invalidateQueries({ queryKey: MANAGER_ATTENDANCE_DAILY_QUERY_KEYS.all(scope) });
    },
    onError: (err) => toast.error(errMsg(err), { id: 'attendance-daily-mark-error' }),
  });

  const markStudentSingle = useCallback(async (vars: SingleMarkVars) => {
    try { await singleMarkMutation.mutateAsync(vars); return true; } catch { return false; }
  }, [singleMarkMutation]);

  const bulkSaveMutation = useMutation({
    mutationFn: async (records: unknown[]) => {
      const size = MANAGER_ATTENDANCE_DAILY_LIMITS.BULK_MAX;
      let savedCount = 0;
      for (let idx = 0; idx < records.length; idx += size) {
        const chunk = records.slice(idx, idx + size);
        const batchId = `batch-${Math.floor(idx / size)}`;
        const tag = JSON.stringify(chunk);
        const cached = saveKeysRef.current.get(batchId);
        const idemKey = cached && cached.tag === tag ? cached.key : createIdempotencyKey();
        saveKeysRef.current.set(batchId, { tag, key: idemKey });
        const res = await bulkMarkManagerDailyAttendance(chunk, idemKey);
        if (!res.success) throw res;
        saveKeysRef.current.delete(batchId);
        savedCount += chunk.length;
      }
      return savedCount;
    },
    onSuccess: async () => {
      saveKeysRef.current.clear();
      await queryClient.invalidateQueries({ queryKey: MANAGER_ATTENDANCE_DAILY_QUERY_KEYS.all(scope) });
    },
    onError: (err) => toast.error(errMsg(err), { id: 'attendance-daily-save-error' }),
  });

  const evictOverstay = useCallback(async (student: Student) => {
    const nowTime = currentTime();
    try {
      await singleMarkMutation.mutateAsync({ memberId: student.id, status: 'CHECKED_OUT', outTime: nowTime, isOverstay: false });
      toast.success(tUi('toast_overstay_evicted', { name: student.name, time: nowTime }), { id: `attendance-overstay-alert-${student.id}` });
      return true;
    } catch { return false; }
  }, [currentTime, singleMarkMutation, tUi]);

  const updateTurnoverRecord = useCallback(async (student: Student, action: 'vacated' | 'flag_overstay' | 'fake_checkout') => {
    const nowTime = currentTime();
    const payload: SingleMarkVars = action === 'vacated'
      ? { memberId: student.id, status: 'CHECKED_OUT', outTime: student.outTime && student.outTime !== '—' ? student.outTime : nowTime, isOverstay: false }
      : action === 'flag_overstay'
        ? { memberId: student.id, status: 'OVERSTAY', isOverstay: true, applyOverstayFine: true }
        : { memberId: student.id, status: 'PRESENT', outTime: '', isOverstay: false };
    try { await singleMarkMutation.mutateAsync(payload); return true; } catch { return false; }
  }, [currentTime, singleMarkMutation]);

  const saveAttendance = useCallback(async (dateLabel: string, _markedCount?: number) => {
    void _markedCount;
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
    try {
      const savedCount = await bulkSaveMutation.mutateAsync(records);
      toast.success(tUi('toast_save_success', { date: dateLabel, count: savedCount }), { id: 'attendance-daily-save' });
    } catch { /* handled in onError */ }
  }, [bulkSaveMutation, date, students, tUi]);

  return { evictOverstay, updateTurnoverRecord, saveAttendance, exportServerCsv, markStudentSingle, isSaving: bulkSaveMutation.isPending, isMarking: singleMarkMutation.isPending, isExportingCsv };
}
