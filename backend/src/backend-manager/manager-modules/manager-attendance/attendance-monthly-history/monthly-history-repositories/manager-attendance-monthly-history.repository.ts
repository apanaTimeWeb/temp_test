// RESPONSIBILITY: Parameterized SQL repository aggregating monthly attendance calendars and summaries (Rules 0G, 29, 71, 95).
// FLOW: ManagerAttendanceMonthlyHistoryService -> ManagerAttendanceMonthlyHistoryRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_MONTHLY_HISTORY_DEFAULT_TIMEZONE } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-constants/manager-attendance-monthly-history.constants.js';
import { buildMemberMonthlySummary } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-mappers/manager-attendance-monthly-history.mapper.js';
import { buildMemberDateRangeSummary } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-mappers/manager-attendance-monthly-history-range.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerMonthlyHistoryFilters,
  ManagerMonthlyHistoryListResult,
  ManagerMonthlyHistoryLogRow,
  ManagerMonthlyHistoryMemberRow,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-types/manager-attendance-monthly-history.types.js';

/**
 * [Scope: TENANT_DB] Read-only queries across admin_members, admin_shifts, admin_seats, manager_member_attendances, and libraries timezone.
 */
@Injectable()
export class ManagerAttendanceMonthlyHistoryRepository {
  /**
   * Resolves the current YYYY-MM month in the tenant IANA timezone (Rules 71, 124).
   */
  async resolveTenantBusinessClock(manager: EntityManager, libraryId: string): Promise<{ businessDate: string; businessMonth: string }> {
    const rows = (await manager.query(
      `SELECT (NOW() AT TIME ZONE COALESCE(
         (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
         $2::text
       ))::date::text AS "businessDate",
       TO_CHAR(NOW() AT TIME ZONE COALESCE(
         (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
         $2::text
       ), 'YYYY-MM') AS "businessMonth"`,
      [libraryId, MANAGER_MONTHLY_HISTORY_DEFAULT_TIMEZONE],
    )) as Array<{ businessDate?: string; businessMonth?: string }>;
    const fallbackDate = new Intl.DateTimeFormat('en-CA', { timeZone: MANAGER_MONTHLY_HISTORY_DEFAULT_TIMEZONE }).format(new Date());
    const businessDate = rows[0]?.businessDate ?? fallbackDate;
    const businessMonth = rows[0]?.businessMonth ?? businessDate.slice(0, 7);
    return { businessDate, businessMonth };
  }

  async resolveTenantBusinessMonth(manager: EntityManager, libraryId: string): Promise<string> {
    return (await this.resolveTenantBusinessClock(manager, libraryId)).businessMonth;
  }

  /**
   * Fetches paginated member monthly attendance summaries strictly scoped by libraryId and optional/forced branchId.
   */
  async getMonthlySummaries(
    manager: EntityManager,
    libraryId: string,
    query: ManagerMonthlyHistoryFilters,
  ): Promise<ManagerMonthlyHistoryListResult> {
    const [yearNum, monthNum] = query.month.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate();
    const monthLabel = new Date(Date.UTC(yearNum, monthNum - 1, 1)).toLocaleString('en-US', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });

    const monthStart = query.startDate && query.endDate ? query.startDate : `${query.month}-01`;
    const monthEnd = query.startDate && query.endDate ? query.endDate : `${query.month}-${String(daysInMonth).padStart(2, '0')}`;

    const params: unknown[] = [libraryId, monthStart, monthEnd];
    let memberWhere = `m.library_id = $1::uuid AND (m.deleted_at IS NULL OR EXISTS (
      SELECT 1 FROM public.manager_member_attendances ha
       WHERE ha.library_id = m.library_id AND ha.branch_id = m.branch_id
         AND ha.member_id = m.id AND ha.attendance_date BETWEEN $2::date AND $3::date AND ha.deleted_at IS NULL
    ))`;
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
      memberWhere += ` AND LOWER(m.member_code) = LOWER($${params.length}::text)`;
    }

    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 100)));
    const offset = (page - 1) * limit;

    const [countRows, members] = await Promise.all([
      manager.query(`SELECT COUNT(*)::int AS total FROM public.admin_members m WHERE ${memberWhere}`, params) as Promise<Array<{ total: number }>>,
      manager.query(
        `SELECT m.id::text AS id, m.name, m.member_code,
                COALESCE((
                  SELECT STRING_AGG(sh2.name, ' + ' ORDER BY sh2.start_time ASC, sh2.name ASC)
                    FROM public.admin_shifts sh2
                   WHERE sh2.library_id = m.library_id AND sh2.branch_id = m.branch_id AND sh2.deleted_at IS NULL
                     AND (sh2.id = m.shift_id OR sh2.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
                ), sh.name) AS shift_name,
                s.seat_code,
                m.join_date::text AS join_date, m.status::text AS member_status
           FROM public.admin_members m
           LEFT JOIN public.admin_shifts sh
             ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
           LEFT JOIN public.admin_seats s
             ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
          WHERE ${memberWhere}
          ORDER BY m.name ASC, m.id ASC
          LIMIT $${params.length + 1}::int OFFSET $${params.length + 2}::int`,
        [...params, limit, offset],
      ) as Promise<ManagerMonthlyHistoryMemberRow[]>,
    ]);

    const total = Number(countRows[0]?.total ?? 0);
    if (members.length === 0) return { items: [], total, page, limit };

    const memberIds = members.map((m) => m.id);

    const logParams: unknown[] = [libraryId, memberIds, monthStart, monthEnd];
    let logWhere = `library_id = $1::uuid AND member_id = ANY($2::uuid[]) AND attendance_date BETWEEN $3::date AND $4::date AND deleted_at IS NULL`;
    if (query.branchId) {
      logParams.push(query.branchId);
      logWhere += ` AND branch_id = $${logParams.length}::uuid`;
    }

    const [logs, holidayRows] = await Promise.all([
      manager.query(
        `SELECT member_id::text AS member_id, attendance_date::text AS attendance_date,
                status::text AS status, in_time, out_time, check_in_method::text AS check_in_method
           FROM public.manager_member_attendances
          WHERE ${logWhere}
          ORDER BY attendance_date ASC, id ASC`,
        logParams,
      ) as Promise<ManagerMonthlyHistoryLogRow[]>,
      manager.query(
        `SELECT holiday_date::text AS "holidayDate"
           FROM public.admin_holidays
          WHERE library_id = $1::uuid
            AND ($2::uuid IS NULL OR branch_id = $2::uuid OR branch_id IS NULL)
            AND holiday_date >= $3::date AND holiday_date <= $4::date
            AND is_active = true AND deleted_at IS NULL`,
        [libraryId, query.branchId ?? null, monthStart, monthEnd],
      ) as Promise<Array<{ holidayDate: string }>>,
    ]);

    const holidayDates = new Set(holidayRows.map((h) => h.holidayDate.slice(0, 10)));
    const logMap = new Map<string, Map<string, ManagerMonthlyHistoryLogRow>>();
    for (const log of logs) {
      const mMap = logMap.get(log.member_id) ?? new Map<string, ManagerMonthlyHistoryLogRow>();
      mMap.set(log.attendance_date, log);
      logMap.set(log.member_id, mMap);
    }

    const useCustomRange = Boolean(query.startDate && query.endDate);
    const items = members.map((member) =>
      useCustomRange
        ? buildMemberDateRangeSummary(member, logMap.get(member.id) ?? new Map(), query.startDate!, query.endDate!, query.businessDate, holidayDates)
        : buildMemberMonthlySummary(member, logMap.get(member.id) ?? new Map(), query.month, yearNum, monthNum, daysInMonth, monthLabel, query.businessDate, holidayDates),
    );
    return { items, total, page, limit };
  }
}
