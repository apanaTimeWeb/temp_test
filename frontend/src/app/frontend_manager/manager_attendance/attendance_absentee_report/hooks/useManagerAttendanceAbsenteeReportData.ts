'use client';
// DATA FLOW: attendance_absentee_report page -> this hook -> absentee_report.api -> backend; reconciles parent alerts authoritatively.

import {
  fetchManagerAbsenteeReport,
  notifyManagerAbsenteeParent,
  sendManagerAbsenteeAlerts,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/api/manager_attendance_absentee_report.api';
import type { ManagerAttendanceAbsenteeReportSampleAbsentee } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

export function useManagerAttendanceAbsenteeReportData() {
  const [rowsList, setRowsList] = useState<ManagerAttendanceAbsenteeReportSampleAbsentee[]>([]);

  useEffect(() => {
    let active = true;
    void fetchManagerAbsenteeReport()
      .then((res) => {
        if (!active || !res.success) return;
        const rows = Array.isArray(res.data)
          ? res.data
          : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? (res.data as { items: unknown[] }).items
            : [];
        const mapped: ManagerAttendanceAbsenteeReportSampleAbsentee[] = rows.map((raw) => {
          const r = raw as Record<string, unknown>;
          const name = String(r.name ?? 'Student');
          return {
            id: String(r.memberId ?? r.id ?? ''),
            name,
            initials: name.trim().slice(0, 2).toUpperCase() || 'ST',
            smartId: String(r.smartId ?? r.memberCode ?? r.memberId ?? '—'),
            shift: String(r.shiftName ?? r.shift ?? 'Morning'),
            daysAbsent: Number(r.consecutiveAbsentDays ?? r.daysAbsent ?? 0),
            lastSeen: String(r.lastAttendanceDate ?? r.lastSeen ?? '—').slice(0, 10),
            parentPhone: String(r.parentPhone ?? r.emergencyContact ?? r.phone ?? '—'),
            parentEmail: String(r.parentEmail ?? ''),
            notified: Boolean(r.alerted ?? r.notified ?? false),
          };
        });
        setRowsList(mapped);
      })
      .catch(() => {
        if (active) setRowsList([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const notifyParent = useCallback(async (item: ManagerAttendanceAbsenteeReportSampleAbsentee): Promise<boolean> => {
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
    setRowsList((prev) => prev.map((r) => (r.smartId === item.smartId ? { ...r, notified: true } : r)));
    toast.success(`WhatsApp notice dispatched for ${item.name}`, { id: `absentee-whatsapp-${item.smartId}` });
    return true;
  }, []);

  const dispatchBulkAlerts = useCallback(async (filteredIds: Set<string>): Promise<void> => {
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
    setRowsList((prev) => prev.map((r) => (filteredIds.has(r.smartId) ? { ...r, notified: true } : r)));
    toast.success('Bulk WhatsApp alerts queued successfully!', { id: 'absentee-bulk-whatsapp-queued' });
  }, []);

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
