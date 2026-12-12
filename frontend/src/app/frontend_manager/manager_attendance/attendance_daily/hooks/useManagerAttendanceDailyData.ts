'use client';
// DATA FLOW: attendance_daily page -> this hook -> attendance_daily.api -> backend; normalizes daily roster and reconciles bulk saves.

import {
  bulkMarkManagerDailyAttendance,
  fetchManagerDailyAttendance,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/api/manager_attendance_daily.api';
import { MANAGER_ENGAGEMENT_SAMPLE_ATTENDANCE } from '@/app/frontend_manager/manager_attendance/attendance_daily/hooks/ManagerAttendanceDailyDemoRepository';
import type { AttStatus, ManagerAttendanceDailyTimeField, Student } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

const INIT_STUDENTS: Student[] = MANAGER_ENGAGEMENT_SAMPLE_ATTENDANCE.map((student) => ({ ...student }));

function mapLiveStudents(data: unknown): Student[] {
  const rows = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)
      ? (data as { items: unknown[] }).items
      : [];
  return rows.map((raw) => {
    const r = raw as Record<string, unknown>;
    const st = String(r.status ?? 'PRESENT').toUpperCase();
    const status: AttStatus = st === 'ABSENT' ? 'absent' : st === 'LATE' ? 'late' : st === 'PRESENT' ? 'present' : null;
    const name = String(r.memberName ?? r.name ?? 'Student');
    return {
      id: String(r.memberId ?? r.id ?? ''),
      smartId: String(r.smartId ?? r.memberCode ?? r.memberId ?? '—'),
      initials: name.trim().slice(0, 2).toUpperCase() || 'ST',
      name,
      seat: String(r.seatCode ?? r.seat ?? '—'),
      shift: String(r.shiftName ?? r.shift ?? 'Morning'),
      inTime: String(r.inTime ?? '—'),
      outTime: String(r.outTime ?? '—'),
      status,
      phone: String(r.phone ?? '—'),
      consecutiveAbsent: Number(r.consecutiveAbsentDays ?? r.consecutiveAbsent ?? 0),
    };
  });
}

export function useManagerAttendanceDailyData(date: string, isDemoMode: boolean) {
  const [students, setStudents] = useState<Student[]>(() => (isDemoMode ? INIT_STUDENTS : []));

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchManagerDailyAttendance(date)
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load daily attendance.', { id: 'attendance-daily-fetch-error' });
          return;
        }
        setStudents(mapLiveStudents(res.data));
      })
      .catch((err) => {
        if (active) {
          setStudents([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load daily attendance.', { id: 'attendance-daily-fetch-error' });
        }
      });
    return () => { active = false; };
  }, [date, isDemoMode]);

  const setStatus = useCallback((studentId: string, status: AttStatus) => {
    setStudents((p) => p.map((s) => (s.id === studentId ? { ...s, status } : s)));
  }, []);

  const setField = useCallback((studentId: string, field: ManagerAttendanceDailyTimeField, val: string) => {
    setStudents((p) => p.map((s) => (s.id === studentId ? { ...s, [field]: val } : s)));
  }, []);

  const evictOverstay = useCallback((student: Student) => {
    setStudents((prev) => prev.map((s) => (s.id === student.id ? { ...s, isOverstay: false, outTime: '15:30' } : s)));
    toast.success(
      `Overstay alert dispatched to ${student.name} (${student.seat || 'Assigned Seat'}). Vacate request issued for incoming evening shift student.`,
      { id: `attendance-overstay-alert-${student.id}` },
    );
  }, []);

  const saveAttendance = useCallback(async (dateLabel: string, markedCount: number) => {
    if (!isDemoMode) {
      const validStatuses = new Set(['PRESENT', 'ABSENT', 'LATE', 'ON_LEAVE', 'CHECKED_IN', 'CHECKED_OUT', 'OVERSTAY']);
      const records = students
        .map((s) => ({
          memberId: s.id,
          date,
          status: String(s.status || '').toUpperCase().replace(/\s+/g, '_'),
          ...(s.inTime ? { inTime: s.inTime } : {}),
          ...(s.outTime ? { outTime: s.outTime } : {}),
        }))
        .filter((r) => validStatuses.has(r.status));
      if (records.length === 0) {
        toast.info('Please mark at least one student before saving.', { id: 'attendance-daily-save-empty' });
        return;
      }
      try {
        const res = await bulkMarkManagerDailyAttendance(records);
        if (!res.success) {
          toast.error(res.message || 'Failed to save daily attendance', { id: 'attendance-daily-save-error' });
          return;
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save daily attendance', { id: 'attendance-daily-save-error' });
        return;
      }
    }
    toast.success(`Attendance for ${dateLabel} (${markedCount} students recorded) saved successfully.`, { id: 'attendance-daily-save' });
  }, [date, isDemoMode, students]);

  return { students, setStatus, setField, evictOverstay, saveAttendance };
}
