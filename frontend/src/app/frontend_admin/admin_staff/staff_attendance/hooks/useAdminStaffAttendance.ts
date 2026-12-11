'use client';

import {
  ADMIN_STAFF_ATTENDANCE_DEMO_DATA,
  ADMIN_STAFF_LEAVE_REQUEST_DEMO_DATA,
  ADMIN_STAFF_ROSTER_DEMO_DATA,
} from '@/app/frontend_admin/admin_staff/staff_attendance/config/admin_staff_attendance.demo_data';
import type {
  RegularizeAttendanceInput,
  StaffAttendanceRecord,
  StaffLeaveRequest,
  StaffRosterSlot,
} from '@/app/frontend_admin/admin_staff/staff_attendance/schemas/AdminStaffAttendanceSchema';
import type {
  AdminStaffAttendanceModel,
  StaffAttendanceFilterState,
  StaffAttendanceKpiSummary,
  StaffAttendanceViewTab,
} from '@/app/frontend_admin/admin_staff/staff_attendance/types/AdminStaffAttendanceTypes';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { ADMIN_STAFF_ATTENDANCE_API } from '@/app/frontend_admin/admin_staff/staff_attendance/config/admin_staff_attendance.url_config';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

export function useAdminStaffAttendance(): AdminStaffAttendanceModel {
  const t = useTranslations('ADMIN_STAFF_ATTENDANCE');
  const { selectedBranchId: globalBranchId } = useAdminBranch();
  const isDemoMode = isFrontendDemoModeEnabled();

  const [tab, setTab] = useState<StaffAttendanceViewTab>('logs');
  const [selectedBranchId, setSelectedBranchId] = useState<string>(globalBranchId || 'all');
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [selectedShift, setSelectedShift] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    if (globalBranchId) setSelectedBranchId(globalBranchId);
  }, [globalBranchId]);

  const [records, setRecords] = useState<StaffAttendanceRecord[]>(() =>
    isDemoMode ? ADMIN_STAFF_ATTENDANCE_DEMO_DATA : []
  );
  const [leaveRequests, setLeaveRequests] = useState<StaffLeaveRequest[]>(() =>
    isDemoMode ? ADMIN_STAFF_LEAVE_REQUEST_DEMO_DATA : []
  );
  const [rosterSlots, setRosterSlots] = useState<StaffRosterSlot[]>(() =>
    isDemoMode ? ADMIN_STAFF_ROSTER_DEMO_DATA : []
  );
  const [inspectingRecord, setInspectingRecord] = useState<StaffAttendanceRecord | null>(null);
  const [regularizingRecord, setRegularizingRecord] = useState<StaffAttendanceRecord | null>(null);

  const effectiveBranchId = selectedBranchId === 'all' && globalBranchId !== 'all' ? globalBranchId : selectedBranchId;

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void apiFetch<Array<StaffAttendanceRecord & Record<string, unknown>>>(ADMIN_STAFF_ATTENDANCE_API.LIST, { method: 'GET' }).then((res) => {
      if (active && res.success && Array.isArray(res.data)) {
        const normalized: StaffAttendanceRecord[] = res.data.map((raw) => {
          const r = raw as unknown as Record<string, unknown>;
          const totalMins = typeof r.totalMinutes === 'number' ? r.totalMinutes : null;
          return {
            id: String(r.id ?? ''),
            staffId: String(r.staffId ?? ''),
            staffName: String(r.staffName ?? 'Staff Member'),
            role: String(r.role ?? 'STAFF'),
            avatarUrl: typeof r.avatarUrl === 'string' ? r.avatarUrl : undefined,
            branchId: String(r.branchId ?? ''),
            branchName: String(r.branchName ?? 'Main Branch'),
            shiftType: (r.shiftType as StaffAttendanceRecord['shiftType']) ?? 'MORNING',
            shiftTiming: String(r.shiftTiming ?? ''),
            date: String(r.date ?? r.attendanceDate ?? ''),
            clockIn: (r.clockIn ?? r.clockInAt ?? null) as string | null,
            clockOut: (r.clockOut ?? r.clockOutAt ?? null) as string | null,
            totalHours:
              typeof r.totalHours === 'number'
                ? r.totalHours
                : totalMins !== null
                  ? Number((totalMins / 60).toFixed(2))
                  : null,
            status: (r.status as StaffAttendanceRecord['status']) ?? 'PRESENT',
            notes: typeof r.notes === 'string' ? r.notes : undefined,
          };
        });
        setRecords(normalized);
      }
    }).catch(() => undefined);

    const qs = effectiveBranchId && effectiveBranchId !== 'all' ? `?branchId=${encodeURIComponent(effectiveBranchId)}` : '';
    void apiFetch<Array<Record<string, unknown>>>(`${ADMIN_STAFF_ATTENDANCE_API.ROSTER}${qs}`, { method: 'GET' })
      .then((res) => {
        if (!active || !res.success || !Array.isArray(res.data)) return;
        setRosterSlots(
          res.data.map((r) => ({
            id: String(r.id ?? ''),
            staffId: String(r.staffId ?? ''),
            staffName: String(r.staffName ?? 'Staff Member'),
            role: String(r.role ?? 'STAFF'),
            branchId: String(r.branchId ?? ''),
            branchName: String(r.branchName ?? 'Main Branch'),
            shiftType: (r.shiftType as StaffRosterSlot['shiftType']) ?? 'MORNING',
            timing: String(r.timing ?? r.shiftTiming ?? ''),
            daysActive: Array.isArray(r.daysActive) ? r.daysActive.map(String) : [],
          })),
        );
      })
      .catch(() => undefined);

    void apiFetch<Array<Record<string, unknown>>>(`${ADMIN_STAFF_ATTENDANCE_API.LIST}/leaves${qs}`, { method: 'GET' })
      .then((res) => {
        if (!active || !res.success || !Array.isArray(res.data)) return;
        setLeaveRequests(
          res.data.map((r) => ({
            id: String(r.id ?? ''),
            staffId: String(r.staffId ?? ''),
            staffName: String(r.staffName ?? 'Staff Member'),
            role: String(r.role ?? 'STAFF'),
            branchId: String(r.branchId ?? ''),
            branchName: String(r.branchName ?? 'Main Branch'),
            leaveType: (r.leaveType as StaffLeaveRequest['leaveType']) ?? 'CASUAL',
            startDate: String(r.startDate ?? '').slice(0, 10),
            endDate: String(r.endDate ?? '').slice(0, 10),
            daysCount: Number(r.daysCount ?? 1),
            reason: String(r.reason ?? ''),
            status: (r.status as StaffLeaveRequest['status']) ?? 'PENDING',
          })),
        );
      })
      .catch(() => undefined);

    return () => { active = false; };
  }, [effectiveBranchId, isDemoMode]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (effectiveBranchId !== 'all' && r.branchId !== effectiveBranchId) return false;
      if (selectedShift !== 'all' && r.shiftType !== selectedShift) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return r.staffName.toLowerCase().includes(q) || r.staffId.toLowerCase().includes(q) || r.role.toLowerCase().includes(q);
    });
  }, [records, effectiveBranchId, selectedShift, statusFilter, searchQuery]);

  const filteredRoster = useMemo(() => {
    const rosterSource = isDemoMode ? ADMIN_STAFF_ROSTER_DEMO_DATA : rosterSlots;
    return rosterSource.filter((slot) => {
      if (effectiveBranchId !== 'all' && slot.branchId !== effectiveBranchId) return false;
      if (selectedShift !== 'all' && slot.shiftType !== selectedShift) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return slot.staffName.toLowerCase().includes(q) || slot.role.toLowerCase().includes(q);
    });
  }, [effectiveBranchId, isDemoMode, rosterSlots, selectedShift, searchQuery]);

  const filteredLeaves = useMemo(() => {
    return leaveRequests.filter((l) => {
      if (effectiveBranchId !== 'all' && l.branchId !== effectiveBranchId) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return l.staffName.toLowerCase().includes(q) || l.role.toLowerCase().includes(q);
    });
  }, [leaveRequests, effectiveBranchId, searchQuery]);

  const kpis: StaffAttendanceKpiSummary = useMemo(() => {
    const totalStaff = filteredRecords.length;
    const presentCount = filteredRecords.filter((r) => r.status === 'PRESENT').length;
    const lateCount = filteredRecords.filter((r) => r.status === 'LATE').length;
    const absentCount = filteredRecords.filter((r) => r.status === 'ABSENT').length;
    const onLeaveCount = filteredRecords.filter((r) => r.status === 'ON_LEAVE').length;
    return {
      totalStaff,
      presentCount,
      lateCount,
      absentCount,
      onLeaveCount,
      attendanceRatePercent: totalStaff > 0 ? Math.round(((presentCount + lateCount) / totalStaff) * 100) : 0,
    };
  }, [filteredRecords]);

  const handleRegularizeSubmit = useCallback((input: RegularizeAttendanceInput) => {
    const target = records.find((r) => r.id === input.recordId);
    setRecords((prev) =>
      prev.map((r) =>
        r.id === input.recordId ? { ...r, status: input.newStatus, clockIn: input.clockIn, clockOut: input.clockOut ?? r.clockOut, notes: input.reason } : r
      )
    );
    const idempotencyKey = createIdempotencyKey();
    void apiFetch(ADMIN_STAFF_ATTENDANCE_API.REGULARIZE, {
      method: 'POST',
      idempotencyKey,
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({
        branchId: target?.branchId ?? '',
        staffId: target?.staffId ?? '',
        attendanceDate: target?.date ?? new Date().toISOString().slice(0, 10),
        status: input.newStatus,
        regularizationNote: (input.reason || 'Attendance regularized by Admin').slice(0, 255),
        ...(target?.totalHours !== null && target?.totalHours !== undefined ? { totalHours: String(target.totalHours) } : {}),
      }),
    }).catch((err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to regularize attendance');
    });
    toast.success(t('TOAST_REGULARIZE_SUCCESS', { name: target?.staffName ?? 'Staff Member' }), { id: 'admin-staff-attendance-regularize' });
    setRegularizingRecord(null);
  }, [records, t]);

  const handleLeaveAction = useCallback((leaveId: string, action: 'APPROVE' | 'REJECT') => {
    setLeaveRequests((prev) =>
      prev.map((l) => (l.id === leaveId ? { ...l, status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED' } : l))
    );
    const idempotencyKey = createIdempotencyKey();
    void apiFetch(`${ADMIN_STAFF_ATTENDANCE_API.LIST}/leaves/${encodeURIComponent(leaveId)}/decision`, {
      method: 'PATCH',
      idempotencyKey,
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({ status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED' }),
    }).catch((err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update leave decision');
    });
    const target = leaveRequests.find((l) => l.id === leaveId);
    toast.success(action === 'APPROVE' ? `Leave approved for ${target?.staffName}` : `Leave rejected for ${target?.staffName}`, { id: 'admin-staff-attendance-leave' });
  }, [leaveRequests]);

  const filters: StaffAttendanceFilterState = {
    tab,
    selectedBranchId: effectiveBranchId,
    selectedDate,
    selectedShift,
    statusFilter,
    searchQuery,
  };

  return {
    filters, setTab, setSelectedBranchId, setSelectedDate, setSelectedShift, setStatusFilter, setSearchQuery,
    kpis, records: filteredRecords, rosterSlots: filteredRoster, leaveRequests: filteredLeaves, isDemoMode,
    inspectingRecord, setInspectingRecord, regularizingRecord, setRegularizingRecord,
    handleRegularizeSubmit, handleLeaveAction,
  };
}
export default useAdminStaffAttendance;
