// RESPONSIBILITY: Parameterized SQL repository aggregating monthly attendance calendars and summaries.
// FLOW: ManagerAttendanceMonthlyHistoryService -> ManagerAttendanceMonthlyHistoryRepository -> PostgreSQL (admin_members, admin_shifts, admin_seats, manager_member_attendances)

import { Injectable } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type {
  ManagerAttendanceMonthlyDayDomain,
  ManagerStudentMonthlyAttendanceDomain,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-domain/manager-attendance-monthly-history.domain.js';
import type { ManagerAttendanceMonthlyHistoryQueryDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-dto/manager-attendance-monthly-history.dto.js';

interface MemberInfoRow {
  id: string;
  name: string;
  member_code: string;
  shift_name: string | null;
  seat_code: string | null;
}

interface DayLogRow {
  member_id: string;
  attendance_date: string;
  status: string;
  in_time: string | null;
  out_time: string | null;
  check_in_method: string | null;
}

/**
 * [Scope: TENANT_DB] manager-attendance-monthly-history.repository implementation.
 */
@Injectable()
export class ManagerAttendanceMonthlyHistoryRepository {
  private mapDayStatus(raw: string): 'present' | 'absent' | 'late' | 'holiday' {
    const norm = raw.toUpperCase();
    if (norm === 'LATE') return 'late';
    if (norm === 'ON_LEAVE') return 'holiday';
    if (norm === 'ABSENT') return 'absent';
    return 'present';
  }

  private computeHours(inTime: string | null, outTime: string | null): number {
    if (!inTime || !outTime) return 0;
    const [ih, im] = inTime.split(':').map(Number);
    const [oh, om] = outTime.split(':').map(Number);
    if ([ih, im, oh, om].some((n) => Number.isNaN(n))) return 0;
    const diff = (oh * 60 + om - (ih * 60 + im)) / 60;
    return diff > 0 ? Math.round(diff * 10) / 10 : 0;
  }

  async getMonthlySummaries(
    manager: EntityManager,
    libraryId: string,
    query: ManagerAttendanceMonthlyHistoryQueryDto,
  ): Promise<ManagerStudentMonthlyAttendanceDomain[]> {
    const targetMonth = query.month ?? new Date().toISOString().slice(0, 7);
    const [yearNum, monthNum] = targetMonth.split('-').map(Number);
    const daysInMonth = new Date(yearNum, monthNum, 0).getDate();
    const monthLabel = new Date(yearNum, monthNum - 1, 1).toLocaleString('en-US', {
      month: 'long',
      year: 'numeric',
    });

    const params: unknown[] = [libraryId];
    let memberWhere = `m.library_id = $1::uuid AND m.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      memberWhere += ` AND m.branch_id = $${params.length}::uuid`;
    }
    if (query.memberId) {
      params.push(query.memberId);
      memberWhere += ` AND m.id = $${params.length}::uuid`;
    }
    if (query.smartId?.trim()) {
      params.push(query.smartId.trim());
      memberWhere += ` AND LOWER(m.member_code) = LOWER($${params.length})`;
    }

    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 100));
    const offset = (page - 1) * limit;
    params.push(limit, offset);

    const members = (await manager.query(
      `SELECT m.id, m.name, m.member_code, sh.name AS shift_name, s.seat_code
         FROM public.admin_members m
         LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
         LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
        WHERE ${memberWhere}
        ORDER BY m.name ASC
        LIMIT $${params.length - 1}::int OFFSET $${params.length}::int`,
      params,
    )) as MemberInfoRow[];

    if (members.length === 0) return [];

    const memberIds = members.map((m) => m.id);
    const monthStart = `${targetMonth}-01`;
    const monthEnd = `${targetMonth}-${String(daysInMonth).padStart(2, '0')}`;

    const logs = (await manager.query(
      `SELECT member_id, attendance_date::text, status, in_time, out_time, check_in_method
         FROM public.manager_member_attendances
        WHERE library_id = $1::uuid AND member_id = ANY($2::uuid[])
          AND attendance_date BETWEEN $3::date AND $4::date
          AND deleted_at IS NULL
        ORDER BY attendance_date ASC`,
      [libraryId, memberIds, monthStart, monthEnd],
    )) as DayLogRow[];

    const logMap = new Map<string, Map<string, DayLogRow>>();
    for (const log of logs) {
      const mMap = logMap.get(log.member_id) ?? new Map<string, DayLogRow>();
      mMap.set(log.attendance_date, log);
      logMap.set(log.member_id, mMap);
    }

    return members.map((member) => {
      const memberLogs = logMap.get(member.id) ?? new Map<string, DayLogRow>();
      const dailyLogs: ManagerAttendanceMonthlyDayDomain[] = [];
      let presentDays = 0;
      let absentDays = 0;
      let lateDays = 0;
      let holidayDays = 0;
      let totalStudyHours = 0;

      for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${targetMonth}-${String(day).padStart(2, '0')}`;
        const dt = new Date(yearNum, monthNum - 1, day);
        const dayOfWeek = dt.toLocaleString('en-US', { weekday: 'short' });
        const isSunday = dt.getDay() === 0;
        const row = memberLogs.get(dateStr);

        if (row) {
          const st = this.mapDayStatus(row.status);
          const hours = this.computeHours(row.in_time, row.out_time);
          if (st === 'present') presentDays++;
          else if (st === 'late') lateDays++;
          else if (st === 'holiday') holidayDays++;
          else absentDays++;
          totalStudyHours += hours;

          dailyLogs.push({
            dayNumber: day,
            dateStr,
            dayOfWeek,
            isSunday,
            status: st,
            inTime: row.in_time ?? '-',
            outTime: row.out_time ?? '-',
            studyHours: hours,
            verificationMethod: row.check_in_method ?? 'MANUAL',
          });
        } else if (isSunday) {
          holidayDays++;
          dailyLogs.push({
            dayNumber: day,
            dateStr,
            dayOfWeek,
            isSunday: true,
            status: 'holiday',
            inTime: '-',
            outTime: '-',
            studyHours: 0,
            verificationMethod: '-',
          });
        }
      }

      const totalWorkingDays = Math.max(0, daysInMonth - holidayDays);
      const attended = presentDays + lateDays;
      const attendanceRate = totalWorkingDays > 0 ? Math.round((attended / totalWorkingDays) * 100) : 0;

      return {
        studentId: member.id,
        studentName: member.name,
        smartId: member.member_code,
        shift: member.shift_name ?? 'Full Day',
        seat: member.seat_code ?? 'Unassigned',
        month: targetMonth,
        monthLabel,
        totalDays: daysInMonth,
        totalWorkingDays,
        presentDays,
        absentDays,
        lateDays,
        holidayDays,
        attendanceRate,
        totalStudyHours: Math.round(totalStudyHours * 10) / 10,
        dailyLogs,
      };
    });
  }
}
