'use client';
// RESPONSIBILITY: URL-synchronized filter state for attendance_absentee_report.

import type { ManagerAbsenteeTimeHorizon } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';
import { useCallback, useEffect, useState } from 'react';

const HORIZONS = new Set<ManagerAbsenteeTimeHorizon>(['all', 'today', 'this_week', 'this_month', 'custom']);
const ALERT_FILTERS = new Set<'all' | 'pending' | 'notified'>(['all', 'pending', 'notified']);
const LEAVE_FILTERS = new Set<'all' | 'unexcused_risk' | 'on_leave'>(['all', 'unexcused_risk', 'on_leave']);

function readParam(key: string): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(key);
}

export function useManagerAttendanceAbsenteeFilters() {
  const [timeHorizon, setTimeHorizon] = useState<ManagerAbsenteeTimeHorizon>(() => {
    const raw = readParam('horizon') as ManagerAbsenteeTimeHorizon | null;
    return raw && HORIZONS.has(raw) ? raw : 'all';
  });
  const [customStartDate, setCustomStartDate] = useState(() => readParam('from') ?? '');
  const [customEndDate, setCustomEndDate] = useState(() => readParam('to') ?? '');
  const [threshold, setThreshold] = useState(() => readParam('minDays') ?? '3');
  const [shift, setShift] = useState(() => readParam('shift') ?? 'All');
  const [alertStatusFilter, setAlertStatusFilter] = useState<'all' | 'pending' | 'notified'>(() => {
    const raw = readParam('alert') as 'all' | 'pending' | 'notified' | null;
    return raw && ALERT_FILTERS.has(raw) ? raw : 'all';
  });
  const [leaveStatusFilter, setLeaveStatusFilter] = useState<'all' | 'unexcused_risk' | 'on_leave'>(() => {
    const raw = readParam('leave') as 'all' | 'unexcused_risk' | 'on_leave' | null;
    return raw && LEAVE_FILTERS.has(raw) ? raw : 'all';
  });
  const [searchQuery, setSearchQuery] = useState(() => readParam('q') ?? '');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const sync = (k: string, v: string | null) => {
      if (v) url.searchParams.set(k, v);
      else url.searchParams.delete(k);
    };
    sync('horizon', timeHorizon !== 'all' ? timeHorizon : null);
    sync('from', customStartDate || null);
    sync('to', customEndDate || null);
    sync('minDays', threshold !== '3' ? threshold : null);
    sync('shift', shift !== 'All' ? shift : null);
    sync('alert', alertStatusFilter !== 'all' ? alertStatusFilter : null);
    sync('leave', leaveStatusFilter !== 'all' ? leaveStatusFilter : null);
    sync('q', searchQuery.trim() || null);
    window.history.replaceState(null, '', url.toString());
  }, [timeHorizon, customStartDate, customEndDate, threshold, shift, alertStatusFilter, leaveStatusFilter, searchQuery]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() !== '' ||
      shift !== 'All' ||
      threshold !== '3' ||
      timeHorizon !== 'all' ||
      alertStatusFilter !== 'all' ||
      leaveStatusFilter !== 'all' ||
      customStartDate !== '' ||
      customEndDate !== '',
  );

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setShift('All');
    setThreshold('3');
    setTimeHorizon('all');
    setAlertStatusFilter('all');
    setLeaveStatusFilter('all');
    setCustomStartDate('');
    setCustomEndDate('');
  }, []);

  return {
    timeHorizon, setTimeHorizon,
    customStartDate, setCustomStartDate,
    customEndDate, setCustomEndDate,
    threshold, setThreshold,
    shift, setShift,
    alertStatusFilter, setAlertStatusFilter,
    leaveStatusFilter, setLeaveStatusFilter,
    searchQuery, setSearchQuery,
    hasActiveFilters,
    resetFilters,
  };
}
