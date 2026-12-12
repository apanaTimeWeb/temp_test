'use client';
// DATA FLOW: attendance_monthly_history page -> this hook -> attendance_monthly_history.api -> backend; surfaces fetch errors cleanly.

import { fetchManagerAttendanceMonthlyHistory } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/api/manager_attendance_monthly_history.api';
import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_SAMPLE_STUDENTS } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/hooks/ManagerAttendanceMonthlyHistoryDemoRepository';
import type { Student } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

const INIT_STUDENTS: Student[] = MANAGER_ATTENDANCE_MONTHLY_HISTORY_SAMPLE_STUDENTS.map((s) => ({ ...s }));

export function useManagerAttendanceMonthlyHistoryData(resolvedMonth: string | undefined, isDemoMode: boolean) {
  const [students, setStudents] = useState<Student[]>(() => (isDemoMode ? INIT_STUDENTS : []));

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchManagerAttendanceMonthlyHistory(resolvedMonth)
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load monthly attendance history.', {
            id: 'attendance-monthly-history-fetch-error',
          });
          return;
        }
        const rows = Array.isArray(res.data)
          ? res.data
          : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? (res.data as { items: unknown[] }).items
            : [];
        setStudents(rows as Student[]);
      })
      .catch((err) => {
        if (active) {
          setStudents([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load monthly attendance history.', {
            id: 'attendance-monthly-history-fetch-error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [isDemoMode, resolvedMonth]);

  return { students, initialDemoStudents: INIT_STUDENTS };
}
