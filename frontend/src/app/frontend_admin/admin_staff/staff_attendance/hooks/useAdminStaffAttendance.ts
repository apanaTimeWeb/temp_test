'use client';
// DATA FLOW: staff_attendance route/container -> this hook -> useAdminStaffAttendanceData -> owning module components; state and query updates return through explicit typed callbacks.

import { useAdminStaffAttendanceData } from '@/app/frontend_admin/admin_staff/staff_attendance/hooks/useAdminStaffAttendanceData';
import { toLocalCalendarIsoDate } from '@/app/frontend_admin/admin_staff/staff_attendance/utils/resolveAdminStaffAttendanceErrorMessage';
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
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { useCallback, useEffect, useMemo, useState } from 'react';

export function useAdminStaffAttendance(): AdminStaffAttendanceModel {
  const { selectedBranchId: globalBranchId } = useAdminBranch();

  const [tab, setTab] = useAdminApplicationInfrastructureUrlQueryState<StaffAttendanceViewTab>('tab', 'logs', { validValues: ['logs', 'roster', 'leaves'] });
  const [selectedBranchId, setSelectedBranchId] = useState<string>(globalBranchId || 'all');
  const [urlDate, setUrlDate] = useAdminApplicationInfrastructureUrlQueryState<string>('date', '');
  const isDateFilterActive = /^\d{4}-\d{2}-\d{2}$/.test(urlDate);
  const selectedDate = isDateFilterActive ? urlDate : toLocalCalendarIsoDate();
  const [selectedShift, setSelectedShift] = useAdminApplicationInfrastructureUrlQueryState<string>('shift', 'all');
  const [statusFilter, setStatusFilter] = useAdminApplicationInfrastructureUrlQueryState<string>('status', 'all');
  const [searchQuery, setSearchQuery] = useAdminApplicationInfrastructureUrlQueryState<string>('q', '');
  const [inspectingRecord, setInspectingRecord] = useState<StaffAttendanceRecord | null>(null);
  const [regularizingRecord, setRegularizingRecord] = useState<StaffAttendanceRecord | null>(null);

  const setSelectedDate = useCallback((date: string) => { setUrlDate(date); }, [setUrlDate]);
  const clearDateFilter = useCallback(() => { setUrlDate(''); }, [setUrlDate]);

  const normalizedGlobalBranchId = globalBranchId?.trim() || 'all';
  useEffect(() => {
    setSelectedBranchId(normalizedGlobalBranchId);
  }, [normalizedGlobalBranchId]);

  const effectiveBranchId = selectedBranchId === 'all' && normalizedGlobalBranchId !== 'all' ? normalizedGlobalBranchId : selectedBranchId;
  const {
    records,
    activeStaffCount,
    rosterSlots,
    leaveRequests,
    shiftOptions,
    isLoadingShiftOptions,
    regularizeRecord,
    decideLeave,
    isRegularizing,
    isDecidingLeave,
    pendingLeaveId,
    isLoading,
    isError,
    error,
    errorMessage,
    reload,
  } = useAdminStaffAttendanceData(effectiveBranchId, isDateFilterActive ? selectedDate : undefined);

  const filteredRecords = useMemo(() => {
    const normalizedShiftFilter = selectedShift.trim().toLowerCase();
    return records.filter((r) => {
      if (effectiveBranchId !== 'all' && r.branchId !== effectiveBranchId) return false;
      if (isDateFilterActive && selectedDate && r.date && r.date !== selectedDate) return false;
      if (selectedShift !== 'all') {
        const shiftTypeMatch = (r.shiftType ?? '').trim().toLowerCase() === normalizedShiftFilter;
        const shiftNameMatch = (r.shiftName ?? '').trim().toLowerCase() === normalizedShiftFilter;
        if (!shiftTypeMatch && !shiftNameMatch) return false;
      }
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return r.staffName.toLowerCase().includes(q) || r.staffId.toLowerCase().includes(q) || r.role.toLowerCase().includes(q);
    });
  }, [records, effectiveBranchId, isDateFilterActive, selectedDate, selectedShift, statusFilter, searchQuery]);

  const filteredRoster = useMemo(() => {
    const normalizedShiftFilter = selectedShift.trim().toLowerCase();
    return rosterSlots.filter((slot) => {
      if (effectiveBranchId !== 'all' && slot.branchId !== effectiveBranchId) return false;
      if (selectedShift !== 'all' && (slot.shiftType ?? '').trim().toLowerCase() !== normalizedShiftFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return slot.staffName.toLowerCase().includes(q) || slot.role.toLowerCase().includes(q);
    });
  }, [effectiveBranchId, rosterSlots, selectedShift, searchQuery]);

  const filteredLeaves = useMemo(() => {
    return leaveRequests.filter((l) => {
      if (effectiveBranchId !== 'all' && l.branchId !== effectiveBranchId) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return l.staffName.toLowerCase().includes(q) || l.role.toLowerCase().includes(q);
    });
  }, [leaveRequests, effectiveBranchId, searchQuery]);

  const kpis: StaffAttendanceKpiSummary = useMemo(() => {
    const totalRecords = filteredRecords.length;
    const totalStaff = typeof activeStaffCount === 'number'
      ? activeStaffCount
      : new Set([
        ...filteredRoster.map((slot) => slot.staffId),
        ...filteredRecords.map((r) => r.staffId),
      ]).size;
    const presentCount = filteredRecords.filter((r) => r.status === 'PRESENT').length;
    const lateCount = filteredRecords.filter((r) => r.status === 'LATE').length;
    const absentCount = filteredRecords.filter((r) => r.status === 'ABSENT').length;
    const onLeaveStaff = new Set(filteredRecords.filter((r) => r.status === 'ON_LEAVE').map((r) => r.staffId));
    for (const leave of filteredLeaves) {
      if (leave.status !== 'APPROVED') continue;
      if (isDateFilterActive && selectedDate && (leave.startDate > selectedDate || leave.endDate < selectedDate)) continue;
      onLeaveStaff.add(leave.staffId);
    }
    const onLeaveCount = onLeaveStaff.size;
    return {
      totalStaff,
      presentCount,
      lateCount,
      absentCount,
      onLeaveCount,
      attendanceRatePercent: totalRecords > 0 ? Math.round(((presentCount + lateCount) / totalRecords) * 100) : 0,
    };
  }, [activeStaffCount, filteredRecords, filteredRoster, filteredLeaves, isDateFilterActive, selectedDate]);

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
    kpis, records: filteredRecords, rosterSlots: filteredRoster, leaveRequests: filteredLeaves,
    shiftOptions, isLoadingShiftOptions,
    inspectingRecord, setInspectingRecord, regularizingRecord, setRegularizingRecord,
    handleRegularizeSubmit, handleLeaveAction, isRegularizing, isDecidingLeave, pendingLeaveId,
    isLoading, isError, error, errorMessage, reload, isDateFilterActive, clearDateFilter,
  };
}
export default useAdminStaffAttendance;
