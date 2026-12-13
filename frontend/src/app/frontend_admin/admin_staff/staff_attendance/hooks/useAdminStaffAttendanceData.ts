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
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

export function useAdminStaffAttendanceData(effectiveBranchId: string) {
  const t = useTranslations('ADMIN_STAFF_ATTENDANCE');
  const queryClient = useQueryClient();
  const regularizeKeyRef = useRef<string | null>(null);
  const leaveKeyRef = useRef<string | null>(null);

  const logsQuery = useQuery({
    queryKey: ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.logs({ branchId: effectiveBranchId }),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<StaffAttendanceRecord[]> => {
      const res = await fetchAdminStaffAttendance(effectiveBranchId);
      if (!res.success || !Array.isArray(res.data)) {
        throw new Error(res.message || 'Failed to load staff attendance.');
      }
      return normalizeAttendance(res.data);
    },
  });

  const rosterQuery = useQuery({
    queryKey: ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.roster({ branchId: effectiveBranchId }),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<StaffRosterSlot[]> => {
      const res = await fetchAdminStaffRoster(effectiveBranchId);
      if (!res.success || !Array.isArray(res.data)) {
        throw new Error(res.message || 'Failed to load staff roster.');
      }
      return normalizeRoster(res.data);
    },
  });

  const leavesQuery = useQuery({
    queryKey: ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.leaves({ branchId: effectiveBranchId }),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<StaffLeaveRequest[]> => {
      const res = await fetchAdminStaffLeaves(effectiveBranchId);
      if (!res.success || !Array.isArray(res.data)) {
        throw new Error(res.message || 'Failed to load leave requests.');
      }
      return normalizeLeaves(res.data);
    },
  });

  const records = useMemo(() => logsQuery.data ?? [], [logsQuery.data]);
  const rosterSlots = useMemo(() => rosterQuery.data ?? [], [rosterQuery.data]);
  const leaveRequests = useMemo(() => leavesQuery.data ?? [], [leavesQuery.data]);

  const regularizeMutation = useMutation({
    mutationFn: async (vars: {
      body: {
        branchId: string;
        staffId: string;
        attendanceDate: string;
        status: string;
        regularizationNote: string;
        totalHours?: string;
      };
      idempotencyKey: string;
    }) => {
      const res = await regularizeAdminStaffAttendance(vars.body, vars.idempotencyKey);
      if (!res.success) {
        throw new Error(res.message || 'Failed to regularize attendance');
      }
      return res;
    },
    onSuccess: async () => {
      regularizeKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.all });
    },
  });

  const leaveDecisionMutation = useMutation({
    mutationFn: async (vars: {
      leaveId: string;
      status: 'APPROVED' | 'REJECTED';
      idempotencyKey: string;
    }) => {
      const res = await decideAdminStaffLeave(vars.leaveId, vars.status, vars.idempotencyKey);
      if (!res.success) {
        throw new Error(res.message || 'Failed to update leave decision');
      }
      return res;
    },
    onSuccess: async () => {
      leaveKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.all });
    },
  });

  const regularizeRecord = useCallback(async (input: RegularizeAttendanceInput) => {
    const target = records.find((r) => r.id === input.recordId);
    const idempotencyKey = regularizeKeyRef.current ?? (regularizeKeyRef.current = createIdempotencyKey());
    try {
      await regularizeMutation.mutateAsync({
        body: {
          branchId: target?.branchId ?? '',
          staffId: target?.staffId ?? '',
          attendanceDate: target?.date ?? new Date().toISOString().slice(0, 10),
          status: input.newStatus,
          regularizationNote: (input.reason || 'Attendance regularized by Admin').slice(0, 255),
          ...(target?.totalHours !== null && target?.totalHours !== undefined ? { totalHours: String(target.totalHours) } : {}),
        },
        idempotencyKey,
      });
      toast.success(t('TOAST_REGULARIZE_SUCCESS', { name: target?.staffName ?? 'Staff Member' }), { id: 'admin-staff-attendance-regularize' });
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to regularize attendance', { id: 'admin-staff-attendance-regularize-error' });
      return false;
    }
  }, [records, regularizeMutation, t]);

  const decideLeave = useCallback(async (leaveId: string, action: 'APPROVE' | 'REJECT') => {
    const target = leaveRequests.find((l) => l.id === leaveId);
    const nextStatus = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    const idempotencyKey = leaveKeyRef.current ?? (leaveKeyRef.current = createIdempotencyKey());
    try {
      await leaveDecisionMutation.mutateAsync({ leaveId, status: nextStatus, idempotencyKey });
      toast.success(action === 'APPROVE' ? `Leave approved for ${target?.staffName}` : `Leave rejected for ${target?.staffName}`, { id: 'admin-staff-attendance-leave' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update leave decision', { id: 'admin-staff-attendance-leave-error' });
    }
  }, [leaveDecisionMutation, leaveRequests]);

  return { records, rosterSlots, leaveRequests, regularizeRecord, decideLeave };
}
