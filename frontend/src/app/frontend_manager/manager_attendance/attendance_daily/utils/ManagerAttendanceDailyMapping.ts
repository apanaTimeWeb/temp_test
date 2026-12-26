// RESPONSIBILITY: Module-local pure row mapping and tenant-TZ clock helpers for attendance_daily.

import type { AttStatus, Student } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';

export const DEFAULT_ATTENDANCE_TIMEZONE = 'Asia/Kolkata';

export function formatTenantBusinessTime(now: Date = new Date(), timeZone = DEFAULT_ATTENDANCE_TIMEZONE): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(now)
    .replace(/^24:/, '00:');
}

export function isStudentInTurnoverQueue(student: Student): boolean {
  if (student.isOverstay) return true;
  if (student.isTurnoverVerified) return false;
  return student.status === 'present' && Boolean(student.outTime) && student.outTime !== '—';
}

export function mapLiveStudents(data: unknown): Student[] {
  const rows = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)
      ? (data as { items: unknown[] }).items
      : [];
  return rows.map((raw) => {
    const r = raw as Record<string, unknown>;
    const st = String(r.status ?? '').toUpperCase();
    const status: AttStatus =
      st === 'ABSENT' || st === 'ON_LEAVE' || st === 'EXCUSED'
        ? 'absent'
        : st === 'LATE'
          ? 'late'
          : st === 'PRESENT' || st === 'CHECKED_IN' || st === 'CHECKED_OUT' || st === 'OVERSTAY'
            ? 'present'
            : null;
    const name = String(r.studentName ?? r.memberName ?? r.name ?? '').trim();
    const parts = name.split(/\s+/).filter(Boolean);
    const initials = parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : name.slice(0, 2).toUpperCase();
    const verified = Boolean(r.isTurnoverVerified ?? r.turnoverVerifiedAt ?? st === 'CHECKED_OUT');
    return {
      id: String(r.memberId ?? r.id ?? ''),
      ...(r.branchId ? { branchId: String(r.branchId) } : {}),
      smartId: String(r.smartId ?? r.memberCode ?? r.memberId ?? ''),
      initials,
      name,
      seat: String(r.seatCode ?? r.seat ?? ''),
      shift: String(r.shiftName ?? r.shift ?? ''),
      shiftEnd: r.shiftEnd ? String(r.shiftEnd) : undefined,
      inTime: String(r.inTime ?? ''),
      outTime: String(r.outTime ?? ''),
      status,
      phone: r.phone ? String(r.phone) : undefined,
      isOverstay: Boolean(r.isOverstay ?? st === 'OVERSTAY'),
      overstayMinutes: typeof r.overstayMinutes === 'number' ? r.overstayMinutes : 0,
      consecutiveAbsent: Number(r.consecutiveAbsentDays ?? r.consecutiveAbsent ?? 0),
      isTurnoverVerified: verified,
      turnoverVerifiedAt: r.turnoverVerifiedAt ? String(r.turnoverVerifiedAt) : null,
    };
  });
}
