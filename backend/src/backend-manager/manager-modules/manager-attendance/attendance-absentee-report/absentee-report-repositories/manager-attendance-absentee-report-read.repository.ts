// RESPONSIBILITY: Concern-split parameterized SQL read repository for manager absentee report (Rules 7, 0G, 29, 71, 95).
// FLOW: ManagerAttendanceAbsenteeReportService -> ManagerAttendanceAbsenteeReportReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_ABSENTEE_REPORT_DEFAULT_TIMEZONE } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-constants/manager-attendance-absentee-report.constants.js';
import { ManagerAttendanceAbsenteeReportMapper } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-mappers/manager-attendance-absentee-report.mapper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAbsenteeReportRowDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-domain/manager-attendance-absentee-report.domain.js';
import type {
  ManagerAbsenteeDbRow,
  ManagerAbsenteeListFilters,
  ManagerAbsenteeListResult,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-types/manager-attendance-absentee-report.types.js';

const ABSENTEE_FROM_AND_SELECT = `
  SELECT
    m.id::text AS member_id,
    m.branch_id::text AS branch_id,
    m.name,
    m.member_code,
    COALESCE((
      SELECT STRING_AGG(sh2.name, ' + ' ORDER BY sh2.start_time ASC, sh2.name ASC)
        FROM public.admin_shifts sh2
       WHERE sh2.library_id = m.library_id AND sh2.branch_id = m.branch_id AND sh2.deleted_at IS NULL
         AND (sh2.id = m.shift_id OR sh2.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
    ), sh.name) AS shift_name,
    COALESCE(m.consecutive_absent_days, 0)::int AS consecutive_absent_days,
    (SELECT MAX(ap.attendance_date)::text
       FROM public.manager_member_attendances ap
      WHERE ap.library_id = m.library_id AND ap.branch_id = m.branch_id AND ap.member_id = m.id
        AND ap.deleted_at IS NULL AND ap.status::text IN ('PRESENT', 'LATE')) AS last_seen,
    m.parent_phone,
    COALESCE(NULLIF(BTRIM(m.parent_email), ''), m.email) AS parent_email,
    COALESCE(att.parent_notified, false) AS parent_notified,
    COALESCE(att.excused, false) AS excused,
    att.leave_reason,
    att.leave_duration
  FROM public.admin_members m
  LEFT JOIN public.admin_shifts sh
    ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
  LEFT JOIN LATERAL (
    SELECT a.parent_notified, a.excused, a.leave_reason, a.leave_duration
      FROM public.manager_member_attendances a
     WHERE a.library_id = m.library_id AND a.branch_id = m.branch_id AND a.member_id = m.id
       AND a.deleted_at IS NULL AND a.status::text IN ('ABSENT', 'EXCUSED')
     ORDER BY a.attendance_date DESC, a.id DESC
     LIMIT 1
  ) att ON true`;

const escapeLike = (raw: string): string => raw.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');

/**
 * [Scope: TENANT_DB] Read-only queries across admin_members, admin_shifts, manager_member_attendances, and libraries timezone.
 */
@Injectable()
export class ManagerAttendanceAbsenteeReportReadRepository {
  /**
   * Resolves the current YYYY-MM-DD business date in the tenant IANA timezone (Rules 71, 124).
   */
  async resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    const rows = (await manager.query(
      `SELECT (NOW() AT TIME ZONE COALESCE(
         (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
         $2::text
       ))::date::text AS "businessDate"`,
      [libraryId, MANAGER_ABSENTEE_REPORT_DEFAULT_TIMEZONE],
    )) as Array<{ businessDate?: string }>;
    return rows[0]?.businessDate ?? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  }

  /**
   * Lists paginated consecutive absentees strictly scoped to libraryId and optional/forced branchId.
   */
  async listAbsentees(
    manager: EntityManager,
    libraryId: string,
    query: ManagerAbsenteeListFilters,
  ): Promise<ManagerAbsenteeListResult> {
    const minDays = Math.max(1, Number(query.minDays ?? 1));
    const params: unknown[] = [libraryId];
    const outerFilters: string[] = [];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE'`;
    if (query.leaveStatus !== 'on_leave') {
      params.push(minDays);
      if (query.leaveStatus === 'unexcused_risk') {
        where += ` AND COALESCE(m.consecutive_absent_days, 0) >= $${params.length}::int`;
      } else {
        where += ` AND (COALESCE(m.consecutive_absent_days, 0) >= $${params.length}::int OR EXISTS (
          SELECT 1 FROM (
            SELECT a.excused
              FROM public.manager_member_attendances a
             WHERE a.library_id = m.library_id AND a.branch_id = m.branch_id AND a.member_id = m.id
               AND a.deleted_at IS NULL AND a.status::text IN ('ABSENT', 'EXCUSED')
             ORDER BY a.attendance_date DESC, a.id DESC
             LIMIT 1
          ) latest_att WHERE latest_att.excused = true
        ))`;
      }
    }
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    const shift = query.shift?.trim();
    if (shift && shift.toLowerCase() !== 'all') {
      const shiftTokens = shift.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      if (shiftTokens.length > 0) {
        const patterns = shiftTokens.map((tok) => `%${escapeLike(tok)}%`);
        params.push(patterns);
        outerFilters.push(`LOWER(COALESCE(q.shift_name, '')) LIKE ANY($${params.length}::text[]) ESCAPE '\\'`);
      }
    }
    if (query.alertStatus === 'notified') outerFilters.push(`q.parent_notified = true`);
    else if (query.alertStatus === 'pending') outerFilters.push(`q.parent_notified = false`);
    if (query.leaveStatus === 'on_leave') outerFilters.push(`q.excused = true`);
    else if (query.leaveStatus === 'unexcused_risk') outerFilters.push(`q.excused = false`);
    const search = query.search?.trim();
    if (search) {
      params.push(`%${escapeLike(search)}%`);
      const idx = params.length;
      outerFilters.push(`(LOWER(COALESCE(q.name, '')) LIKE LOWER($${idx}) ESCAPE '\\' OR LOWER(COALESCE(q.member_code, '')) LIKE LOWER($${idx}) ESCAPE '\\' OR COALESCE(q.parent_phone, '') LIKE $${idx} ESCAPE '\\')`);
    }
    if (query.timeHorizon && query.timeHorizon !== 'all') {
      const bizDate = await this.resolveTenantBusinessDate(manager, libraryId);
      if (query.timeHorizon === 'today') {
        params.push(bizDate);
        outerFilters.push(`(q.last_seen IS NOT NULL AND q.last_seen::date = $${params.length}::date)`);
      } else if (query.timeHorizon === 'this_week') {
        params.push(bizDate);
        outerFilters.push(`(q.last_seen IS NOT NULL AND q.last_seen::date <= $${params.length}::date AND q.last_seen::date >= ($${params.length}::date - INTERVAL '7 days')::date)`);
      } else if (query.timeHorizon === 'this_month') {
        params.push(bizDate);
        outerFilters.push(`(q.last_seen IS NOT NULL AND DATE_TRUNC('month', q.last_seen::date) = DATE_TRUNC('month', $${params.length}::date))`);
      } else if (query.timeHorizon === 'custom') {
        if (query.fromDate) {
          params.push(query.fromDate);
          outerFilters.push(`(q.last_seen IS NOT NULL AND q.last_seen::date >= $${params.length}::date)`);
        }
        if (query.toDate) {
          params.push(query.toDate);
          outerFilters.push(`(q.last_seen IS NOT NULL AND q.last_seen::date <= $${params.length}::date)`);
        }
      }
    }
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 100)));
    const offset = (page - 1) * limit;
    if (outerFilters.length === 0) {
      const [countRows, rows] = await Promise.all([
        manager.query(`SELECT COUNT(*)::int AS total FROM public.admin_members m WHERE ${where}`, params) as Promise<Array<{ total: number }>>,
        manager.query(`${ABSENTEE_FROM_AND_SELECT} WHERE ${where} ORDER BY m.consecutive_absent_days DESC, m.name ASC, m.id ASC LIMIT $${params.length + 1}::int OFFSET $${params.length + 2}::int`, [...params, limit, offset]) as Promise<ManagerAbsenteeDbRow[]>,
      ]);
      return { items: rows.map((row) => ManagerAttendanceAbsenteeReportMapper.toDomain(row)), total: Number(countRows[0]?.total ?? 0), page, limit };
    }
    const outerWhere = outerFilters.join(' AND ');
    const baseSub = `${ABSENTEE_FROM_AND_SELECT} WHERE ${where}`;
    const [countRows, rows] = await Promise.all([
      manager.query(`SELECT COUNT(*)::int AS total FROM (${baseSub}) q WHERE ${outerWhere}`, params) as Promise<Array<{ total: number }>>,
      manager.query(`SELECT q.member_id, q.branch_id, q.name, q.member_code, q.shift_name, q.consecutive_absent_days, q.last_seen, q.parent_phone, q.parent_email, q.parent_notified, q.excused, q.leave_reason, q.leave_duration FROM (${baseSub}) q WHERE ${outerWhere} ORDER BY q.consecutive_absent_days DESC, q.name ASC, q.member_id ASC LIMIT $${params.length + 1}::int OFFSET $${params.length + 2}::int`, [...params, limit, offset]) as Promise<ManagerAbsenteeDbRow[]>,
    ]);
    return { items: rows.map((row) => ManagerAttendanceAbsenteeReportMapper.toDomain(row)), total: Number(countRows[0]?.total ?? 0), page, limit };
  }

  /**
   * Loads a single member absentee report row strictly scoped by libraryId and optional/forced branchId.
   */
  async findMemberReportRow(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    branchId?: string,
  ): Promise<ManagerAbsenteeReportRowDomain | undefined> {
    const rows = (await manager.query(
      `${ABSENTEE_FROM_AND_SELECT}
        WHERE m.library_id = $1::uuid AND m.id = $2::uuid
          AND ($3::uuid IS NULL OR m.branch_id = $3::uuid)
          AND m.deleted_at IS NULL
        LIMIT 1`,
      [libraryId, memberId, branchId ?? null],
    )) as ManagerAbsenteeDbRow[];
    return rows[0] ? ManagerAttendanceAbsenteeReportMapper.toDomain(rows[0]) : undefined;
  }
}
