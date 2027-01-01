// RESPONSIBILITY: Concern-split parameterized SQL read repository for manager daily attendance (Rules 7, 0G, 29, 71, 95).
// FLOW: ManagerAttendanceDailyService -> ManagerAttendanceDailyReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_ATTENDANCE_DAILY_DEFAULT_TIMEZONE } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-constants/manager-attendance-daily.constants.js';
import { ManagerAttendanceDailyMapper } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-mappers/manager-attendance-daily.mapper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAttendanceDailyRecordDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-domain/manager-attendance-daily.domain.js';
import type {
  ManagerAttendanceDailyBusinessClock,
  ManagerAttendanceDailyDbRow,
  ManagerAttendanceDailyListFilters,
  ManagerAttendanceDailyListResult,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-types/manager-attendance-daily.types.js';

const DAILY_SELECT_COLS = `
  COALESCE(a.id, m.id)::text AS id, m.branch_id::text AS branch_id, m.id::text AS member_id,
  m.member_code, m.name AS student_name,
  COALESCE((
    SELECT STRING_AGG(sh2.name, ' + ' ORDER BY sh2.start_time ASC, sh2.name ASC)
      FROM public.admin_shifts sh2
     WHERE sh2.library_id = m.library_id AND sh2.branch_id = m.branch_id AND sh2.deleted_at IS NULL
       AND (sh2.id = COALESCE(a.shift_id, m.shift_id) OR sh2.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
  ), sh.name) AS shift_name,
  sh.end_time AS shift_end, s.seat_code,
  COALESCE(a.attendance_date::text, $2::text) AS attendance_date,
  COALESCE(a.status::text, 'NOT_MARKED') AS status,
  a.in_time, a.out_time, a.check_in_method::text AS check_in_method,
  COALESCE(a.is_overstay, false) AS is_overstay, COALESCE(a.overstay_minutes, 0)::int AS overstay_minutes,
  COALESCE(a.excused, false) AS excused, a.leave_reason, m.phone,
  COALESCE(m.consecutive_absent_days, 0)::int AS consecutive_absent_days,
  a.turnover_verified_at::text AS turnover_verified_at`;

/**
 * [Scope: TENANT_DB] Read-only queries across admin_members, manager_member_attendances, admin_shifts, admin_seats, and libraries timezone.
 */
@Injectable()
export class ManagerAttendanceDailyReadRepository {
  /**
   * Resolves the current YYYY-MM-DD date and HH:mm time in the tenant IANA timezone (Rules 71, 124).
   */
  async resolveTenantBusinessClock(manager: EntityManager, libraryId: string): Promise<ManagerAttendanceDailyBusinessClock> {
    const rows = (await manager.query(
      `SELECT
         (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), $2::text))::date::text AS "businessDate",
         TO_CHAR(NOW() AT TIME ZONE COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), $2::text), 'HH24:MI') AS "businessTime"`,
      [libraryId, MANAGER_ATTENDANCE_DAILY_DEFAULT_TIMEZONE],
    )) as Array<{ businessDate?: string; businessTime?: string }>;
    const now = new Date();
    const tzTime = new Intl.DateTimeFormat('en-GB', {
      timeZone: MANAGER_ATTENDANCE_DAILY_DEFAULT_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
      .format(now)
      .replace(/^24:/, '00:');
    return {
      businessDate: rows[0]?.businessDate ?? new Intl.DateTimeFormat('en-CA', { timeZone: MANAGER_ATTENDANCE_DAILY_DEFAULT_TIMEZONE }).format(now),
      businessTime: rows[0]?.businessTime ?? tzTime,
    };
  }

  async listBranchShifts(manager: EntityManager, libraryId: string, branchId?: string): Promise<Array<{ id: string; name: string; startTime: string; endTime: string }>> {
    const params: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    return (await manager.query(
      `SELECT id::text AS id, name, COALESCE(start_time::text, '') AS "startTime", COALESCE(end_time::text, '') AS "endTime"
         FROM public.admin_shifts WHERE library_id = $1::uuid AND deleted_at IS NULL AND active = true${branchId ? ' AND branch_id = $2::uuid' : ''}
        ORDER BY start_time ASC, name ASC LIMIT 100`,
      params,
    )) as Array<{ id: string; name: string; startTime: string; endTime: string }>;
  }

  /**
   * Lists paginated daily attendance records scoped strictly to libraryId and optional/forced branchId.
   */
  async listDailyAttendance(
    manager: EntityManager,
    libraryId: string,
    query: ManagerAttendanceDailyListFilters,
  ): Promise<ManagerAttendanceDailyListResult> {
    const params: unknown[] = [libraryId, query.date];
    let where = `m.library_id = $1::uuid AND ((m.deleted_at IS NULL AND m.status::text = 'ACTIVE') OR a.id IS NOT NULL)`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    if (query.shiftId) {
      params.push(query.shiftId);
      where += ` AND (COALESCE(a.shift_id, m.shift_id) = $${params.length}::uuid OR $${params.length}::uuid = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))`;
    }
    if (query.status) {
      if (query.status === 'OVERSTAY') {
        where += ` AND COALESCE(a.is_overstay, false) = true`;
      } else if (query.status === 'NOT_MARKED') {
        where += ` AND a.id IS NULL`;
      } else if (query.status === 'ON_LEAVE' || query.status === 'EXCUSED') {
        where += ` AND a.status::text = 'EXCUSED'`;
      } else if (query.status === 'CHECKED_IN') {
        where += ` AND a.status::text IN ('PRESENT', 'LATE') AND a.out_time IS NULL`;
      } else if (query.status === 'CHECKED_OUT') {
        where += ` AND a.status::text IN ('PRESENT', 'LATE') AND a.out_time IS NOT NULL`;
      } else {
        params.push(query.status);
        where += ` AND COALESCE(a.status::text, 'NOT_MARKED') = $${params.length}::text`;
      }
    }

    const fromClause = `
      FROM public.admin_members m
      LEFT JOIN public.manager_member_attendances a
        ON a.library_id = m.library_id AND a.branch_id = m.branch_id
       AND a.member_id = m.id AND a.attendance_date = $2::date AND a.deleted_at IS NULL
      LEFT JOIN public.admin_shifts sh
        ON sh.id = COALESCE(a.shift_id, m.shift_id) AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
      LEFT JOIN public.admin_seats s
        ON s.id = COALESCE(a.seat_id, m.seat_id) AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL`;

    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 100)));
    const offset = (page - 1) * limit;

    const [countRows, rows] = await Promise.all([
      manager.query(`SELECT COUNT(*)::int AS total ${fromClause} WHERE ${where}`, params) as Promise<Array<{ total: number }>>,
      manager.query(
        `SELECT ${DAILY_SELECT_COLS} ${fromClause}
          WHERE ${where}
          ORDER BY m.name ASC, m.id ASC
          LIMIT $${params.length + 1}::int OFFSET $${params.length + 2}::int`,
        [...params, limit, offset],
      ) as Promise<ManagerAttendanceDailyDbRow[]>,
    ]);

    return {
      items: rows.map((row) => ManagerAttendanceDailyMapper.toDomain(row)),
      total: Number(countRows[0]?.total ?? 0),
      page,
      limit,
    };
  }

  /**
   * Loads a single marked attendance record strictly scoped by libraryId and branchId.
   */
  async findById(
    manager: EntityManager,
    libraryId: string,
    recordId: string,
    branchId?: string,
  ): Promise<ManagerAttendanceDailyRecordDomain | undefined> {
    const rows = (await manager.query(
      `SELECT
         a.id::text AS id, m.branch_id::text AS branch_id, m.id::text AS member_id,
         m.member_code, m.name AS student_name,
  COALESCE((
    SELECT STRING_AGG(sh2.name, ' + ' ORDER BY sh2.start_time ASC, sh2.name ASC)
      FROM public.admin_shifts sh2
     WHERE sh2.library_id = m.library_id AND sh2.branch_id = m.branch_id AND sh2.deleted_at IS NULL
       AND (sh2.id = COALESCE(a.shift_id, m.shift_id) OR sh2.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
  ), sh.name) AS shift_name,
  sh.end_time AS shift_end, s.seat_code,
         a.attendance_date::text AS attendance_date, a.status::text AS status,
         a.in_time, a.out_time, a.check_in_method::text AS check_in_method,
         COALESCE(a.is_overstay, false) AS is_overstay, COALESCE(a.overstay_minutes, 0)::int AS overstay_minutes,
         COALESCE(a.excused, false) AS excused, a.leave_reason, m.phone,
         COALESCE(m.consecutive_absent_days, 0)::int AS consecutive_absent_days,
         a.turnover_verified_at::text AS turnover_verified_at
       FROM public.manager_member_attendances a
       JOIN public.admin_members m
         ON m.id = a.member_id AND m.library_id = a.library_id AND m.branch_id = a.branch_id
       LEFT JOIN public.admin_shifts sh
         ON sh.id = COALESCE(a.shift_id, m.shift_id) AND sh.library_id = a.library_id AND sh.branch_id = a.branch_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_seats s
         ON s.id = COALESCE(a.seat_id, m.seat_id) AND s.library_id = a.library_id AND s.branch_id = a.branch_id AND s.deleted_at IS NULL
       WHERE a.library_id = $1::uuid AND a.id = $2::uuid
         AND ($3::uuid IS NULL OR a.branch_id = $3::uuid)
         AND a.deleted_at IS NULL LIMIT 1`,
      [libraryId, recordId, branchId ?? null],
    )) as ManagerAttendanceDailyDbRow[];
    return rows[0] ? ManagerAttendanceDailyMapper.toDomain(rows[0]) : undefined;
  }
}
