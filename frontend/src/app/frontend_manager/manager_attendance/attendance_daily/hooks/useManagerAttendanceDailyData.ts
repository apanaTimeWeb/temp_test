'use client';
// DATA FLOW: attendance_daily page -> TanStack Query v5 roster & bulk-mark mutation -> attendance_daily.api -> backend.

import {
  bulkMarkManagerDailyAttendance,
  fetchManagerDailyAttendance,
  markManagerDailyAttendance,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/api/manager_attendance_daily.api';
import { MANAGER_ATTENDANCE_DAILY_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_daily/api/manager_attendance_daily.query_keys';
import type {
  AttStatus,
  ManagerAttendanceDailyTenantScope,
  ManagerAttendanceDailyTimeField,
  Student,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

function mapLiveStudents(data: unknown): Student[] {
  const rows = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)
      ? (data as { items: unknown[] }).items
      : [];
  return rows.map((raw) => {
    const r = raw as Record<string, unknown>;
    const st = String(r.status ?? 'PRESENT').toUpperCase();
    const status: AttStatus =
      st === 'ABSENT' || st === 'ON_LEAVE' || st === 'EXCUSED'
        ? 'absent'
        : st === 'LATE'
          ? 'late'
          : st === 'PRESENT' || st === 'CHECKED_IN' || st === 'CHECKED_OUT' || st === 'OVERSTAY'
            ? 'present'
            : null;
    const name = String(r.studentName ?? r.memberName ?? r.name ?? 'Student');
    return {
      id: String(r.memberId ?? r.id ?? ''),
      smartId: String(r.smartId ?? r.memberCode ?? r.memberId ?? '—'),
      initials: name.trim().slice(0, 2).toUpperCase() || 'ST',
      name,
      seat: String(r.seatCode ?? r.seat ?? '—'),
      shift: String(r.shiftName ?? r.shift ?? 'Morning'),
      shiftEnd: r.shiftEnd ? String(r.shiftEnd) : undefined,
      inTime: String(r.inTime ?? '—'),
      outTime: String(r.outTime ?? '—'),
      status,
      phone: String(r.phone ?? '—'),
      isOverstay: Boolean(r.isOverstay ?? st === 'OVERSTAY'),
      overstayMinutes: Number(r.overstayMinutes ?? 0),
      consecutiveAbsent: Number(r.consecutiveAbsentDays ?? r.consecutiveAbsent ?? 0),
    };
  });
}

export function useManagerAttendanceDailyData(date: string, scope: ManagerAttendanceDailyTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_attendance.errors');
  const queryClient = useQueryClient();
  const saveKeyRef = useRef<string | null>(null);
  const markKeyRef = useRef<{ keyTag: string; key: string } | null>(null);

  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );

  const rosterKey = MANAGER_ATTENDANCE_DAILY_QUERY_KEYS.byDate(date, tenantScope);

  const rosterQuery = useQuery({
    queryKey: rosterKey,
    placeholderData: keepPreviousData,
    staleTime: 20_000,
    queryFn: async (): Promise<Student[]> => {
      const res = await fetchManagerDailyAttendance(date);
      if (!res.success) {
        const msg = res.message || tErrors('LOAD_FAILED');
        toast.error(msg, { id: 'attendance-daily-fetch-error' });
        throw new Error(msg);
      }
      return mapLiveStudents(res.data);
    },
  });

  const students = rosterQuery.data ?? [];

  const setStatus = useCallback((studentId: string, status: AttStatus) => {
    queryClient.setQueryData<Student[]>(rosterKey, (p = []) => p.map((s) => (s.id === studentId ? { ...s, status } : s)));
  }, [queryClient, rosterKey]);

  const setField = useCallback((studentId: string, field: ManagerAttendanceDailyTimeField, val: string) => {
    queryClient.setQueryData<Student[]>(rosterKey, (p = []) => p.map((s) => (s.id === studentId ? { ...s, [field]: val } : s)));
  }, [queryClient, rosterKey]);

  const singleMarkMutation = useMutation({
    mutationFn: async (vars: {
      memberId: string;
      status: string;
      outTime?: string;
      isOverstay?: boolean;
    }) => {
      const tag = `${vars.memberId}:${vars.status}:${date}`;
      if (!markKeyRef.current || markKeyRef.current.keyTag !== tag) {
        markKeyRef.current = { keyTag: tag, key: createIdempotencyKey() };
      }
      const res = await markManagerDailyAttendance(
        {
          memberId: vars.memberId,
          date,
          status: vars.status,
          ...(vars.outTime !== undefined ? { outTime: vars.outTime } : {}),
          ...(vars.isOverstay !== undefined ? { isOverstay: vars.isOverstay } : {}),
        },
        markKeyRef.current.key,
      );
      if (!res.success) throw new Error(res.message || tErrors('SAVE_FAILED'));
      return res.data;
    },
    onSuccess: async () => {
      markKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_ATTENDANCE_DAILY_QUERY_KEYS.all(tenantScope) });
    },
    onError: (err) => {
      toast.error(err instanceof Error && err.message ? err.message : tErrors('SAVE_FAILED'), {
        id: 'attendance-daily-mark-error',
      });
    },
  });

  const evictOverstay = useCallback(
    async (student: Student) => {
      const nowTime = new Date().toTimeString().slice(0, 5);
      const ok = await singleMarkMutation
        .mutateAsync({
          memberId: student.id,
          status: 'CHECKED_OUT',
          outTime: nowTime,
          isOverstay: false,
        })
        .then(() => true)
        .catch(() => false);
      if (ok) {
        toast.success(
          `Overstay alert dispatched to ${student.name} (${student.seat || 'Assigned Seat'}). Seat vacated cleanly at ${nowTime}.`,
          { id: `attendance-overstay-alert-${student.id}` },
        );
      }
      return ok;
    },
    [singleMarkMutation],
  );

  const updateTurnoverRecord = useCallback(
    async (
      student: Student,
      action: 'vacated' | 'flag_overstay' | 'fake_checkout',
    ): Promise<boolean> => {
      const nowTime = new Date().toTimeString().slice(0, 5);
      const payload =
        action === 'vacated'
          ? { memberId: student.id, status: 'CHECKED_OUT', outTime: student.outTime !== '—' ? student.outTime : nowTime, isOverstay: false }
          : action === 'flag_overstay'
            ? { memberId: student.id, status: 'OVERSTAY', isOverstay: true }
            : { memberId: student.id, status: 'PRESENT', outTime: '', isOverstay: false };
      return singleMarkMutation
        .mutateAsync(payload)
        .then(() => true)
        .catch(() => false);
    },
    [singleMarkMutation],
  );

  const bulkSaveMutation = useMutation({
    mutationFn: async (records: unknown[]) => {
      const key = saveKeyRef.current ?? createIdempotencyKey();
      saveKeyRef.current = key;
      const res = await bulkMarkManagerDailyAttendance(records, key);
      if (!res.success) throw new Error(res.message || tErrors('SAVE_FAILED'));
      return res.data;
    },
    onSuccess: async () => {
      saveKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_ATTENDANCE_DAILY_QUERY_KEYS.all(tenantScope) });
    },
    onError: (err) => {
      toast.error(err instanceof Error && err.message ? err.message : tErrors('SAVE_FAILED'), {
        id: 'attendance-daily-save-error',
      });
    },
  });

  const saveAttendance = useCallback(async (dateLabel: string, markedCount: number) => {
    const validStatuses = new Set(['PRESENT', 'ABSENT', 'LATE', 'ON_LEAVE', 'CHECKED_IN', 'CHECKED_OUT', 'OVERSTAY']);
    const records = students
      .map((s) => ({
        memberId: s.id,
        date,
        status: String(s.status || '').toUpperCase().replace(/\s+/g, '_'),
        ...(s.inTime && s.inTime !== '—' ? { inTime: s.inTime } : {}),
        ...(s.outTime && s.outTime !== '—' ? { outTime: s.outTime } : {}),
      }))
      .filter((r) => validStatuses.has(r.status));
    if (records.length === 0) {
      toast.info('Please mark at least one student before saving.', { id: 'attendance-daily-save-empty' });
      return;
    }
    const ok = await bulkSaveMutation.mutateAsync(records).then(() => true).catch(() => false);
    if (ok) {
      toast.success(`Attendance for ${dateLabel} (${markedCount} students recorded) saved successfully.`, { id: 'attendance-daily-save' });
    }
  }, [bulkSaveMutation, date, students]);

  return {
    students,
    setStatus,
    setField,
    evictOverstay,
    updateTurnoverRecord,
    saveAttendance,
    refetchRoster: rosterQuery.refetch,
    isLoading: rosterQuery.isPending,
    isFetching: rosterQuery.isFetching,
    isError: rosterQuery.isError,
    error: rosterQuery.error instanceof Error ? rosterQuery.error.message : null,
    isSaving: bulkSaveMutation.isPending,
  };
}
