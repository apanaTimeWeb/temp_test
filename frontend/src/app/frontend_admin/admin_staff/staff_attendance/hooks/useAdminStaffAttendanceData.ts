'use client';
// DATA FLOW: staff_attendance hook -> this data hook -> staff_attendance.api -> backend; normalizes live records and surfaces errors.

import { ADMIN_STAFF_ATTENDANCE_QUERY_KEYS } from '@/app/frontend_admin/admin_staff/staff_attendance/api/admin_staff_attendance.query_keys';
import {
  decideAdminStaffLeave,
  fetchAdminStaffAttendance,
  fetchAdminStaffLeaves,
  fetchAdminStaffRoster,
  regularizeAdminStaffAttendance,
} from '@/app/frontend_admin/admin_staff/staff_attendance/api/admin_staff_attendance.api';
import type {
  RegularizeAttendanceInput,
  StaffAttendanceRecord,
  StaffLeaveRequest,
  StaffRosterSlot,
} from '@/app/frontend_admin/admin_staff/staff_attendance/schemas/AdminStaffAttendanceSchema';
import {
  normalizeAttendance,
  normalizeLeaves,
  normalizeRoster,
} from '@/app/frontend_admin/admin_staff/staff_attendance/utils/adminStaffAttendanceNormalizers';
import { createIdempotencyKey } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

interface RegularizeBody {
  branchId: string;
  staffId: string;
  attendanceDate: string;
  status: string;
  regularizationNote: string;
  totalHours?: string;
  checkInAt?: string;
  checkOutAt?: string;
}

function toIsoTimestampForDate(attendanceDate: string, rawClock?: string): string | undefined {
  const trimmed = rawClock?.trim();
  if (!trimmed) return undefined;
  if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed) && !Number.isNaN(Date.parse(trimmed))) {
    return trimmed;
  }
  const m12 = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(trimmed);
  if (m12) {
    let h = Number(m12[1]);
    const min = Number(m12[2]);
    const meridiem = m12[3].toUpperCase();
    if (meridiem === 'PM' && h < 12) h += 12;
    if (meridiem === 'AM' && h === 12) h = 0;
    const d = new Date(`${attendanceDate}T${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}:00`);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  const m24 = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (m24) {
    const h = Number(m24[1]);
    const min = Number(m24[2]);
    if (h >= 0 && h <= 23 && min >= 0 && min <= 59) {
      const d = new Date(`${attendanceDate}T${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}:00`);
      if (!Number.isNaN(d.getTime())) return d.toISOString();
    }
  }
  return undefined;
}

export function useAdminStaffAttendanceData(effectiveBranchId: string, attendanceDate?: string) {
  const t = useTranslations('ADMIN_STAFF_ATTENDANCE');
  const queryClient = useQueryClient();
  const regularizeKeyRef = useRef<string | null>(null);
  const leaveKeyRef = useRef<string | null>(null);

  const logsQuery = useQuery({
    queryKey: ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.logs({ branchId: effectiveBranchId, attendanceDate }),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<StaffAttendanceRecord[]> => {
      const res = await fetchAdminStaffAttendance(effectiveBranchId, attendanceDate, 1, 100);
      if (!res.success || !Array.isArray(res.data)) throw new Error(res.message || 'Failed to load staff attendance.');
      return normalizeAttendance(res.data);
    },
  });

  const rosterQuery = useQuery({
    queryKey: ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.roster({ branchId: effectiveBranchId }),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<StaffRosterSlot[]> => {
      const res = await fetchAdminStaffRoster(effectiveBranchId, 1, 100);
      if (!res.success || !Array.isArray(res.data)) throw new Error(res.message || 'Failed to load staff roster.');
      return normalizeRoster(res.data);
    },
  });

  const leavesQuery = useQuery({
    queryKey: ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.leaves({ branchId: effectiveBranchId }),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<StaffLeaveRequest[]> => {
      const res = await fetchAdminStaffLeaves(effectiveBranchId, 1, 100);
      if (!res.success || !Array.isArray(res.data)) throw new Error(res.message || 'Failed to load leave requests.');
      return normalizeLeaves(res.data);
    },
  });

  const records = useMemo(() => logsQuery.data ?? [], [logsQuery.data]);
  const rosterSlots = useMemo(() => rosterQuery.data ?? [], [rosterQuery.data]);
  const leaveRequests = useMemo(() => leavesQuery.data ?? [], [leavesQuery.data]);

  const regularizeMutation = useMutation({
    mutationFn: async (vars: { body: RegularizeBody; idempotencyKey: string }) => {
      const res = await regularizeAdminStaffAttendance(vars.body, vars.idempotencyKey);
      if (!res.success) throw new Error(res.message || 'Failed to regularize attendance');
      return res;
    },
    onSuccess: async () => { regularizeKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.all }); },
  });

  const leaveDecisionMutation = useMutation({
    mutationFn: async (vars: { leaveId: string; status: 'APPROVED' | 'REJECTED'; idempotencyKey: string }) => {
      const res = await decideAdminStaffLeave(vars.leaveId, vars.status, vars.idempotencyKey);
      if (!res.success) throw new Error(res.message || 'Failed to update leave decision');
      return res;
    },
    onSuccess: async () => { leaveKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.all }); },
  });

  const regularizeRecord = useCallback(async (input: RegularizeAttendanceInput) => {
    const target = records.find((r) => r.id === input.recordId);
    const attendanceDt = target?.date || new Date().toISOString().slice(0, 10);
    const checkInAt = toIsoTimestampForDate(attendanceDt, input.clockIn);
    const checkOutAt = toIsoTimestampForDate(attendanceDt, input.clockOut);
    let computedHours =
      target?.totalHours !== null && target?.totalHours !== undefined ? String(target.totalHours) : undefined;
    if (checkInAt && checkOutAt) {
      let diffMs = Date.parse(checkOutAt) - Date.parse(checkInAt);
      if (diffMs <= 0) diffMs += 24 * 60 * 60 * 1000;
      computedHours = (diffMs / (1000 * 60 * 60)).toFixed(2);
    }
    const idempotencyKey = regularizeKeyRef.current ?? (regularizeKeyRef.current = createIdempotencyKey());
    try {
      await regularizeMutation.mutateAsync({
        body: {
          branchId: target?.branchId ?? '',
          staffId: target?.staffId ?? '',
          attendanceDate: attendanceDt,
          status: input.newStatus,
          regularizationNote: (input.reason || 'Attendance regularized by Admin').slice(0, 255),
          ...(computedHours !== undefined ? { totalHours: computedHours } : {}),
          ...(checkInAt ? { checkInAt } : {}),
          ...(checkOutAt ? { checkOutAt } : {}),
        },
        idempotencyKey,
      });
      toast.success(t('TOAST_REGULARIZE_SUCCESS', { name: target?.staffName ?? 'Staff Member' }), { id: 'admin-staff-attendance-regularize' });
      return true;
    } catch (err) {
      toast.error(err instanceof ApiResponseError ? err.message : 'Failed to regularize attendance', { id: 'admin-staff-attendance-regularize-error' });
      return false;
    }
  }, [records, regularizeMutation, t]);

  const decideLeave = useCallback(async (leaveId: string, action: 'APPROVE' | 'REJECT') => {
    const target = leaveRequests.find((l) => l.id === leaveId);
    const idempotencyKey = leaveKeyRef.current ?? (leaveKeyRef.current = createIdempotencyKey());
    try {
      await leaveDecisionMutation.mutateAsync({ leaveId, status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED', idempotencyKey });
      toast.success(action === 'APPROVE' ? `Leave approved for ${target?.staffName}` : `Leave rejected for ${target?.staffName}`, { id: 'admin-staff-attendance-leave' });
    } catch (err) {
      toast.error(err instanceof ApiResponseError ? err.message : 'Failed to update leave decision', { id: 'admin-staff-attendance-leave-error' });
    }
  }, [leaveDecisionMutation, leaveRequests]);

  const reload = useCallback(() => {
    void logsQuery.refetch();
    void rosterQuery.refetch();
    void leavesQuery.refetch();
  }, [logsQuery, rosterQuery, leavesQuery]);

  return {
    records,
    rosterSlots,
    leaveRequests,
    regularizeRecord,
    decideLeave,
    isLoading: logsQuery.isLoading || rosterQuery.isLoading || leavesQuery.isLoading,
    isError: logsQuery.isError || rosterQuery.isError || leavesQuery.isError,
    error: logsQuery.error ?? rosterQuery.error ?? leavesQuery.error,
    reload,
  };
}
