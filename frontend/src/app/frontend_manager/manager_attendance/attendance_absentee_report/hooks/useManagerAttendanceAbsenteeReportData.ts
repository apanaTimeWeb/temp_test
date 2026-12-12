'use client';
// DATA FLOW: attendance_absentee_report page -> this hook -> absentee_report.api -> backend; reconciles parent alerts authoritatively.

import {
  notifyManagerAbsenteeParent,
  sendManagerAbsenteeAlerts,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/api/manager_attendance_absentee_report.api';
import type { ManagerAttendanceAbsenteeReportSampleAbsentee } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/hooks/ManagerAttendanceAbsenteeReportDemoRepository';
import { useManagerAbsenteeReportDemoData } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/hooks/useManagerAttendanceAbsenteeReportDemoData';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

export function useManagerAttendanceAbsenteeReportData(isDemoMode: boolean) {
  const initialRows = useManagerAbsenteeReportDemoData();

  const initialRowsWithDates: ManagerAttendanceAbsenteeReportSampleAbsentee[] = useMemo(() => {
    const today = new Date();
    return initialRows.map((r, idx) => {
      const d = new Date(today);
      d.setDate(d.getDate() - ([1, 3, 5, 8][idx] ?? 14));
      return { ...r, lastSeen: d.toISOString().slice(0, 10) };
    });
  }, [initialRows]);

  const [rowsList, setRowsList] = useState(initialRowsWithDates);

  useEffect(() => {
    setRowsList(initialRowsWithDates);
  }, [initialRowsWithDates]);

  const notifyParent = useCallback(async (item: ManagerAttendanceAbsenteeReportSampleAbsentee): Promise<boolean> => {
    if (!isDemoMode) {
      try {
        const res = await notifyManagerAbsenteeParent(String(item.id));
        if (!res.success) {
          toast.error(res.message || `Failed to record parent alert for ${item.name}`, { id: 'absentee-notify-parent-error' });
          return false;
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : `Failed to record parent alert for ${item.name}`, { id: 'absentee-notify-parent-error' });
        return false;
      }
    }
    setRowsList((prev) => prev.map((r) => (r.smartId === item.smartId ? { ...r, notified: true } : r)));
    toast.success(`WhatsApp notice dispatched for ${item.name}`, { id: `absentee-whatsapp-${item.smartId}` });
    return true;
  }, [isDemoMode]);

  const dispatchBulkAlerts = useCallback(async (filteredIds: Set<string>): Promise<void> => {
    if (!isDemoMode) {
      try {
        const res = await sendManagerAbsenteeAlerts();
        if (!res.success) {
          toast.error(res.message || 'Failed to queue bulk absentee alerts', { id: 'absentee-bulk-alerts-error' });
          return;
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to queue bulk absentee alerts', { id: 'absentee-bulk-alerts-error' });
        return;
      }
    }
    setRowsList((prev) => prev.map((r) => (filteredIds.has(r.smartId) ? { ...r, notified: true } : r)));
    toast.success('Bulk WhatsApp alerts queued successfully!', { id: 'absentee-bulk-whatsapp-queued' });
  }, [isDemoMode]);

  const markExcused = useCallback((studentSmartId: string, reason: string, duration?: string) => {
    setRowsList((prev) => prev.map((r) => (r.smartId === studentSmartId ? { ...r, excused: true, leaveReason: reason, leaveDuration: duration || '10 Days' } : r)));
    toast.success(`Absence for ${studentSmartId} marked as Excused / On Leave (${reason})`, { id: `absentee-excused-${studentSmartId}` });
  }, []);

  const revokeExcused = useCallback((studentSmartId: string) => {
    setRowsList((prev) => prev.map((r) => (r.smartId === studentSmartId ? { ...r, excused: false, leaveReason: undefined } : r)));
    toast.info(`Excused status revoked for ${studentSmartId}`, { id: `absentee-revoke-${studentSmartId}` });
  }, []);

  return { rowsList, notifyParent, dispatchBulkAlerts, markExcused, revokeExcused };
}
