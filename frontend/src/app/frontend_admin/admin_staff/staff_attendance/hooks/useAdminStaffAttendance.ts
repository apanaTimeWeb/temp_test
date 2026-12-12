'use client';
// DATA FLOW: staff_attendance route/container -> this hook -> useAdminStaffAttendanceData -> owning module components; state and query updates return through explicit typed callbacks.

import { ADMIN_STAFF_ROSTER_DEMO_DATA } from '@/app/frontend_admin/admin_staff/staff_attendance/config/admin_staff_attendance.demo_data';
import { useAdminStaffAttendanceData } from '@/app/frontend_admin/admin_staff/staff_attendance/hooks/useAdminStaffAttendanceData';
import type {
  RegularizeAttendanceInput,
  StaffAttendanceRecord,
} from '@/app/frontend_admin/admin_staff/staff_attendance/schemas/AdminStaffAttendanceSchema';
import type {
  AdminStaffAttendanceModel,
  StaffAttendanceFilterState,
  StaffAttendanceKpiSummary,
  StaffAttendanceViewTab,
} from '@/app/frontend_admin/admin_staff/staff_attendance/types/AdminStaffAttendanceTypes';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useCallback, useEffect, useMemo, useState } from 'react';

export function useAdminStaffAttendance(): AdminStaffAttendanceModel {
  const { selectedBranchId: globalBranchId } = useAdminBranch();
  const isDemoMode = isFrontendDemoModeEnabled();

  const [tab, setTab] = useState<StaffAttendanceViewTab>('logs');
  const [selectedBranchId, setSelectedBranchId] = useState<string>(globalBranchId || 'all');
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [selectedShift, setSelectedShift] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [inspectingRecord, setInspectingRecord] = useState<StaffAttendanceRecord | null>(null);
  const [regularizingRecord, setRegularizingRecord] = useState<StaffAttendanceRecord | null>(null);

  useEffect(() => {
    if (globalBranchId) setSelectedBranchId(globalBranchId);
  }, [globalBranchId]);

  const effectiveBranchId = selectedBranchId === 'all' && globalBranchId !== 'all' ? globalBranchId : selectedBranchId;
  const { records, rosterSlots, leaveRequests, regularizeRecord, decideLeave } = useAdminStaffAttendanceData(effectiveBranchId, isDemoMode);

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
    void regularizeRecord(input).then((ok) => {
      if (ok) setRegularizingRecord(null);
    });
  }, [regularizeRecord]);

  const handleLeaveAction = useCallback((leaveId: string, action: 'APPROVE' | 'REJECT') => {
    void decideLeave(leaveId, action);
  }, [decideLeave]);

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
