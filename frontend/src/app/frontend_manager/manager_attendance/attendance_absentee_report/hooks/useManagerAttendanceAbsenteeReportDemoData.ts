import {
  MANAGER_ENGAGEMENT_SAMPLE_ABSENTEES,
  type ManagerAttendanceAbsenteeReportSampleAbsentee,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/hooks/ManagerAttendanceAbsenteeReportDemoRepository';
import { fetchManagerAbsenteeReport } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/api/manager_attendance_absentee_report.api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useEffect, useMemo, useState } from 'react';

/** DATA FLOW: Live absentee report API -> hook state; demo rows only when NEXT_PUBLIC_FRONTEND_DEMO_MODE='true'. */
export function useManagerAbsenteeReportDemoData() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [liveRows, setLiveRows] = useState<ManagerAttendanceAbsenteeReportSampleAbsentee[]>([]);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchManagerAbsenteeReport()
      .then((res) => {
        if (!active || !res.success) return;
        const rows = Array.isArray(res.data)
          ? res.data
          : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? ((res.data as { items: unknown[] }).items)
            : [];
        const mapped: ManagerAttendanceAbsenteeReportSampleAbsentee[] = rows.map((raw) => {
          const r = raw as Record<string, unknown>;
          const name = String(r.name ?? 'Student');
          return {
            id: String(r.memberId ?? r.id ?? ''),
            name,
            initials: name.trim().slice(0, 2).toUpperCase() || 'ST',
            smartId: String(r.smartId ?? r.memberCode ?? r.memberId ?? '—'),
            phone: String(r.phone ?? '—'),
            seat: String(r.seatCode ?? r.seat ?? '—'),
            shift: String(r.shiftName ?? r.shift ?? 'Morning'),
            daysAbsent: Number(r.consecutiveAbsentDays ?? r.daysAbsent ?? 0),
            lastSeen: String(r.lastAttendanceDate ?? r.lastSeen ?? '—').slice(0, 10),
            plan: String(r.planName ?? r.plan ?? 'Standard'),
            parentPhone: String(r.parentPhone ?? r.emergencyContact ?? r.phone ?? '—'),
            parentEmail: String(r.parentEmail ?? ''),
            notified: Boolean(r.alerted ?? r.notified ?? false),
          };
        });
        setLiveRows(mapped);
      })
      .catch(() => {
        if (active) setLiveRows([]);
      });
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  return useMemo(
    () => (isDemoMode ? MANAGER_ENGAGEMENT_SAMPLE_ABSENTEES.map((row) => ({ ...row })) : liveRows),
    [isDemoMode, liveRows]
  );
}
