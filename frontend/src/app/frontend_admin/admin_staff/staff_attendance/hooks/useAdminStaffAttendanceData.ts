'use client';
// DATA FLOW: staff_attendance hook -> this data hook -> staff_attendance.api -> backend; normalizes live records and surfaces safe errors.

import { decideAdminStaffLeave, fetchAdminStaffAttendance, fetchAdminStaffLeaves, fetchAdminStaffRoster, regularizeAdminStaffAttendance } from '@/app/frontend_admin/admin_staff/staff_attendance/api/admin_staff_attendance.api';
import { ADMIN_STAFF_ATTENDANCE_QUERY_KEYS, buildStaffAttendanceScopeKey } from '@/app/frontend_admin/admin_staff/staff_attendance/api/admin_staff_attendance.query_keys';
import type { RegularizeAttendanceInput, StaffAttendanceRecord, StaffLeaveRequest, StaffRosterSlot } from '@/app/frontend_admin/admin_staff/staff_attendance/schemas/AdminStaffAttendanceSchema';
import { normalizeAttendance, normalizeLeaves, normalizeRoster } from '@/app/frontend_admin/admin_staff/staff_attendance/utils/adminStaffAttendanceNormalizers';
import { resolveAdminStaffAttendanceErrorMessage, toAttendanceIsoTimestampForDate } from '@/app/frontend_admin/admin_staff/staff_attendance/utils/resolveAdminStaffAttendanceErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { toast } from 'sonner';

interface RegularizeBody { branchId: string; staffId: string; attendanceDate: string; status: string; regularizationNote: string; totalHours?: string; checkInAt?: string; checkOutAt?: string; }

export function useAdminStaffAttendanceData(effectiveBranchId: string, attendanceDate?: string) {
  const t = useTranslations('ADMIN_STAFF_ATTENDANCE');
  const queryClient = useQueryClient();
  const regularizeKeyRef = useRef<string | null>(null);
  const leaveKeyRef = useRef<string | null>(null);
  const currentUser = getCurrentUser?.('admin') ?? null;
  const currentUserTenantId = typeof currentUser?.tenantId === 'string' ? currentUser.tenantId : null;
  const currentUserId = typeof currentUser?.id === 'string' ? currentUser.id : typeof currentUser?.userId === 'string' ? currentUser.userId : null;
  const scope = useMemo(() => ({ role: currentUser?.role ?? 'admin', libraryId: currentUserTenantId, branchId: effectiveBranchId, userId: currentUserId }), [currentUser?.role, currentUserTenantId, currentUserId, effectiveBranchId]);
  const scopeKey = buildStaffAttendanceScopeKey(scope);
  const prevScopeRef = useRef<string>(scopeKey);
  useEffect(() => { prevScopeRef.current = scopeKey; }, [scopeKey]);
  const keepIfSameScope = <T,>(prev: T | undefined) => (prevScopeRef.current === scopeKey ? prev : undefined);
  const fmtErr = useCallback((err: unknown, key: string) => resolveAdminStaffAttendanceErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t(key) }), [t]);

  const logsQuery = useQuery({
    queryKey: ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.logs({ ...scope, attendanceDate }),
    placeholderData: keepIfSameScope,
    queryFn: async (): Promise<StaffAttendanceRecord[]> => {
      const res = await fetchAdminStaffAttendance(effectiveBranchId, attendanceDate, 1, 100);
      if (!res.success || !Array.isArray(res.data)) throw new Error(res.message || 'Failed to load staff attendance.');
      return normalizeAttendance(res.data);
    },
  });
  const rosterQuery = useQuery({
    queryKey: ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.roster(scope),
    placeholderData: keepIfSameScope,
    queryFn: async (): Promise<StaffRosterSlot[]> => {
      const res = await fetchAdminStaffRoster(effectiveBranchId, 1, 100);
      if (!res.success || !Array.isArray(res.data)) throw new Error(res.message || 'Failed to load staff roster.');
      return normalizeRoster(res.data);
    },
  });
  const leavesQuery = useQuery({
    queryKey: ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.leaves(scope),
    placeholderData: keepIfSameScope,
    queryFn: async (): Promise<StaffLeaveRequest[]> => {
      const res = await fetchAdminStaffLeaves(effectiveBranchId, 1, 100);
      if (!res.success || !Array.isArray(res.data)) throw new Error(res.message || 'Failed to load leave requests.');
      return normalizeLeaves(res.data);
    },
  });

  const records = useMemo(() => logsQuery.data ?? [], [logsQuery.data]);
  const rosterSlots = useMemo(() => rosterQuery.data ?? [], [rosterQuery.data]);
  const leaveRequests = useMemo(() => leavesQuery.data ?? [], [leavesQuery.data]);
  const invalidateAll = () => queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.all });

  const regularizeMutation = useMutation({
    mutationFn: async (vars: { body: RegularizeBody; idempotencyKey: string }) => {
      const res = await regularizeAdminStaffAttendance(vars.body, vars.idempotencyKey);
      if (!res.success) throw new Error(res.message || 'Failed to regularize attendance');
      return res;
    },
    onSuccess: async () => { regularizeKeyRef.current = null; await invalidateAll(); },
  });
  const leaveDecisionMutation = useMutation({
    mutationFn: async (vars: { leaveId: string; status: 'APPROVED' | 'REJECTED'; idempotencyKey: string }) => {
      const res = await decideAdminStaffLeave(vars.leaveId, vars.status, vars.idempotencyKey);
      if (!res.success) throw new Error(res.message || 'Failed to update leave decision');
      return res;
    },
    onSuccess: async () => { leaveKeyRef.current = null; await invalidateAll(); },
  });

  const regularizeRecord = useCallback(async (input: RegularizeAttendanceInput) => {
    if (regularizeMutation.isPending) return false;
    const target = records.find((r) => r.id === input.recordId);
    const attendanceDt = target?.date || new Date().toISOString().slice(0, 10);
    const checkInAt = toAttendanceIsoTimestampForDate(attendanceDt, input.clockIn);
    const checkOutAt = toAttendanceIsoTimestampForDate(attendanceDt, input.clockOut);
    let computedHours = target?.totalHours !== null && target?.totalHours !== undefined ? String(target.totalHours) : undefined;
    if (checkInAt && checkOutAt) {
      let diffMs = Date.parse(checkOutAt) - Date.parse(checkInAt);
      if (diffMs <= 0) diffMs += 24 * 60 * 60 * 1000;
      computedHours = (diffMs / (1000 * 60 * 60)).toFixed(2);
    }
    try {
      await regularizeMutation.mutateAsync({
        body: { branchId: target?.branchId ?? '', staffId: target?.staffId ?? '', attendanceDate: attendanceDt, status: input.newStatus, regularizationNote: (input.reason || 'Attendance regularized by Admin').slice(0, 255), ...(computedHours !== undefined ? { totalHours: computedHours } : {}), ...(checkInAt ? { checkInAt } : {}), ...(checkOutAt ? { checkOutAt } : {}) },
        idempotencyKey: (regularizeKeyRef.current ??= createIdempotencyKey()),
      });
      toast.success(t('TOAST_REGULARIZE_SUCCESS', { name: target?.staffName ?? 'Staff Member' }), { id: 'admin-staff-attendance-regularize' });
      return true;
    } catch (err) {
      toast.error(fmtErr(err, 'TOAST_REGULARIZE_ERROR'), { id: 'admin-staff-attendance-regularize-error' });
      return false;
    }
  }, [fmtErr, records, regularizeMutation, t]);

  const decideLeave = useCallback(async (leaveId: string, action: 'APPROVE' | 'REJECT') => {
    if (leaveDecisionMutation.isPending) return;
    const target = leaveRequests.find((l) => l.id === leaveId);
    try {
      await leaveDecisionMutation.mutateAsync({ leaveId, status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED', idempotencyKey: (leaveKeyRef.current ??= createIdempotencyKey()) });
      toast.success(t(action === 'APPROVE' ? 'TOAST_LEAVE_APPROVED' : 'TOAST_LEAVE_REJECTED', { name: target?.staffName ?? 'Staff Member' }), { id: 'admin-staff-attendance-leave' });
    } catch (err) {
      toast.error(fmtErr(err, 'TOAST_LEAVE_ERROR'), { id: 'admin-staff-attendance-leave-error' });
    }
  }, [fmtErr, leaveDecisionMutation, leaveRequests, t]);

  const reload = useCallback(() => { void logsQuery.refetch(); void rosterQuery.refetch(); void leavesQuery.refetch(); }, [logsQuery, rosterQuery, leavesQuery]);
  const rawError = logsQuery.error ?? rosterQuery.error ?? leavesQuery.error;
  const isError = logsQuery.isError || rosterQuery.isError || leavesQuery.isError;
  return { records, rosterSlots, leaveRequests, regularizeRecord, decideLeave, isLoading: logsQuery.isLoading || rosterQuery.isLoading || leavesQuery.isLoading, isError, error: rawError, errorMessage: isError ? fmtErr(rawError, 'ERR_DESC') : '', reload };
}
