'use client';
// DATA FLOW: staff_attendance hook -> this data hook -> staff_attendance.api -> backend; normalizes live records and surfaces errors.

import {
  decideAdminStaffLeave,
  fetchAdminStaffAttendance,
  fetchAdminStaffLeaves,
  fetchAdminStaffRoster,
  regularizeAdminStaffAttendance,
} from '@/app/frontend_admin/admin_staff/staff_attendance/api/admin_staff_attendance.api';
import {
  ADMIN_STAFF_ATTENDANCE_DEMO_DATA,
  ADMIN_STAFF_LEAVE_REQUEST_DEMO_DATA,
} from '@/app/frontend_admin/admin_staff/staff_attendance/config/admin_staff_attendance.demo_data';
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
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

export function useAdminStaffAttendanceData(effectiveBranchId: string, isDemoMode: boolean) {
  const t = useTranslations('ADMIN_STAFF_ATTENDANCE');
  const [records, setRecords] = useState<StaffAttendanceRecord[]>(() => (isDemoMode ? ADMIN_STAFF_ATTENDANCE_DEMO_DATA : []));
  const [leaveRequests, setLeaveRequests] = useState<StaffLeaveRequest[]>(() => (isDemoMode ? ADMIN_STAFF_LEAVE_REQUEST_DEMO_DATA : []));
  const [rosterSlots, setRosterSlots] = useState<StaffRosterSlot[]>([]);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchAdminStaffAttendance()
      .then((res) => {
        if (!active) return;
        if (!res.success || !Array.isArray(res.data)) {
          toast.error(res.message || 'Failed to load staff attendance.', { id: 'admin-staff-attendance-fetch-error' });
          return;
        }
        setRecords(normalizeAttendance(res.data));
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load staff attendance.', { id: 'admin-staff-attendance-fetch-error' }));

    void fetchAdminStaffRoster(effectiveBranchId)
      .then((res) => {
        if (!active) return;
        if (!res.success || !Array.isArray(res.data)) {
          toast.error(res.message || 'Failed to load staff roster.', { id: 'admin-staff-attendance-roster-fetch-error' });
          return;
        }
        setRosterSlots(normalizeRoster(res.data));
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load staff roster.', { id: 'admin-staff-attendance-roster-fetch-error' }));

    void fetchAdminStaffLeaves(effectiveBranchId)
      .then((res) => {
        if (!active) return;
        if (!res.success || !Array.isArray(res.data)) {
          toast.error(res.message || 'Failed to load leave requests.', { id: 'admin-staff-attendance-leaves-fetch-error' });
          return;
        }
        setLeaveRequests(normalizeLeaves(res.data));
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load leave requests.', { id: 'admin-staff-attendance-leaves-fetch-error' }));

    return () => { active = false; };
  }, [effectiveBranchId, isDemoMode]);

  const regularizeRecord = useCallback(async (input: RegularizeAttendanceInput) => {
    const target = records.find((r) => r.id === input.recordId);
    const applyLocal = () => setRecords((prev) => prev.map((r) => (r.id === input.recordId ? { ...r, status: input.newStatus, clockIn: input.clockIn, clockOut: input.clockOut ?? r.clockOut, notes: input.reason } : r)));
    if (isDemoMode) {
      applyLocal();
      toast.success(t('TOAST_REGULARIZE_SUCCESS', { name: target?.staffName ?? 'Staff Member' }), { id: 'admin-staff-attendance-regularize' });
      return true;
    }
    try {
      const res = await regularizeAdminStaffAttendance({
        branchId: target?.branchId ?? '',
        staffId: target?.staffId ?? '',
        attendanceDate: target?.date ?? new Date().toISOString().slice(0, 10),
        status: input.newStatus,
        regularizationNote: (input.reason || 'Attendance regularized by Admin').slice(0, 255),
        ...(target?.totalHours !== null && target?.totalHours !== undefined ? { totalHours: String(target.totalHours) } : {}),
      });
      if (!res.success) {
        toast.error(res.message || 'Failed to regularize attendance', { id: 'admin-staff-attendance-regularize-error' });
        return false;
      }
      applyLocal();
      toast.success(t('TOAST_REGULARIZE_SUCCESS', { name: target?.staffName ?? 'Staff Member' }), { id: 'admin-staff-attendance-regularize' });
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to regularize attendance', { id: 'admin-staff-attendance-regularize-error' });
      return false;
    }
  }, [isDemoMode, records, t]);

  const decideLeave = useCallback(async (leaveId: string, action: 'APPROVE' | 'REJECT') => {
    const target = leaveRequests.find((l) => l.id === leaveId);
    const nextStatus = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';
    const applyLocal = () => setLeaveRequests((prev) => prev.map((l) => (l.id === leaveId ? { ...l, status: nextStatus } : l)));
    if (isDemoMode) {
      applyLocal();
      toast.success(action === 'APPROVE' ? `Leave approved for ${target?.staffName}` : `Leave rejected for ${target?.staffName}`, { id: 'admin-staff-attendance-leave' });
      return;
    }
    try {
      const res = await decideAdminStaffLeave(leaveId, nextStatus);
      if (!res.success) {
        toast.error(res.message || 'Failed to update leave decision', { id: 'admin-staff-attendance-leave-error' });
        return;
      }
      applyLocal();
      toast.success(action === 'APPROVE' ? `Leave approved for ${target?.staffName}` : `Leave rejected for ${target?.staffName}`, { id: 'admin-staff-attendance-leave' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update leave decision', { id: 'admin-staff-attendance-leave-error' });
    }
  }, [isDemoMode, leaveRequests]);

  return { records, rosterSlots, leaveRequests, regularizeRecord, decideLeave };
}
