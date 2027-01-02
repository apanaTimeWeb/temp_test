// RESPONSIBILITY: Concern-split parameterized SQL read repository for physical seat gap report (Admin parity) and matching waitlist leads.
// FLOW: ManagerAccountingSeatGapReportService -> ManagerAccountingSeatGapReportReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_SEAT_GAP_DEFAULT_CURRENCY } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-constants/manager-accounting-seat-gap-report.constants.js';
import { ManagerAccountingSeatGapReportMapper } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-mappers/manager-accounting-seat-gap-report.mapper.js';
import { resolveSeatGapBusinessDate } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-repositories/manager-accounting-seat-gap-report-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerSeatGapLeadItem,
  ManagerSeatGapLeadListResult,
  ManagerSeatGapReportListResult,
  SeatGapSqlRow,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-types/manager-accounting-seat-gap-report.types.js';

/**
 * [Scope: TENANT_DB] Read-only queries across physical admin_seats, admin_shifts, admin_members, manager_seat_allocation_history, and admin_enquiries.
 */
@Injectable()
export class ManagerAccountingSeatGapReportReadRepository {
  /**
   * Lists physical FREE/MAINTENANCE/BROKEN seats with real gapDays and BigInt estimated revenue loss (MGR-28.1 parity with Admin).
   */
  async getSeatGapReport(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    pagination?: { page?: number; limit?: number },
  ): Promise<ManagerSeatGapReportListResult> {
    const businessDate = await resolveSeatGapBusinessDate(manager, libraryId);
    const params: unknown[] = [libraryId, businessDate, MANAGER_SEAT_GAP_DEFAULT_CURRENCY];
    let branchParam: string | null = null;
    if (branchId) {
      params.push(branchId);
      branchParam = `$${params.length}::uuid`;
    }
    const page = Math.max(1, Number(pagination?.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(pagination?.limit ?? 50)));
    const offset = (page - 1) * limit;
    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;

    const todayExpr = `$2::date`;
    const activeExpiryExpr = `LEAST(lm.max_expiry_date::date, ${todayExpr})`;
    const historyReleasedExpr = `LEAST(shist.max_released_date::date, ${todayExpr})`;
    // FIN-11: Use tenant_tz for timestamp->date conversions, filter lm to expired/inactive members, and pick dominant currency.
    const lastOccExpr = `CASE WHEN s.status::text IN ('MAINTENANCE', 'BROKEN') AND s.last_maintenance_date IS NOT NULL THEN LEAST(s.last_maintenance_date::date, ${todayExpr}) ELSE COALESCE(GREATEST(${activeExpiryExpr}, ${historyReleasedExpr}), (s.created_at AT TIME ZONE tenant_tz.tz)::date) END`;
    const seatBranchFilter = branchParam ? ` AND s.branch_id = ${branchParam}` : '';
    const subBranchFilter = branchParam ? ` AND branch_id = ${branchParam}` : '';

    const sql = `
      WITH tenant_tz AS (
        SELECT COALESCE(
          (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
          'UTC'
        ) AS tz
      ),
      currency_ref AS (
        SELECT COALESCE(
          (SELECT sh0.currency FROM public.admin_shifts sh0 WHERE sh0.library_id = $1::uuid AND sh0.deleted_at IS NULL GROUP BY sh0.currency ORDER BY COUNT(*) DESC, sh0.currency ASC LIMIT 1),
          (SELECT p.currency FROM public.admin_payments p WHERE p.library_id = $1::uuid AND p.deleted_at IS NULL AND p.status::text IN ('PAID', 'COMPLETED') GROUP BY p.currency ORDER BY COUNT(*) DESC, SUM(p.amount_minor) DESC, p.currency ASC LIMIT 1),
          $3::text
        ) AS currency
      ),
      shist AS (
        SELECT seat_id, branch_id,
               MAX(COALESCE(occupied_till, (updated_at AT TIME ZONE tenant_tz.tz)::date)) AS max_released_date
          FROM public.manager_seat_allocation_history
         CROSS JOIN tenant_tz
         WHERE library_id = $1::uuid
           AND deleted_at IS NULL
           AND status::text IN ('RELEASED', 'COMPLETED')${subBranchFilter}
         GROUP BY seat_id, branch_id
      ),
      lm AS (
        SELECT seat_id, branch_id, MAX(expiry_date) AS max_expiry_date
          FROM public.admin_members
         WHERE library_id = $1::uuid
           AND deleted_at IS NULL
           AND seat_id IS NOT NULL
           AND (status::text IN ('EXPIRED', 'SUSPENDED', 'BLOCKED', 'LEFT', 'ALUMNI', 'INACTIVE') OR expiry_date < ${todayExpr})
           AND expiry_date <= ${todayExpr}${subBranchFilter}
         GROUP BY seat_id, branch_id
      )
      SELECT
        s.id::text AS seat_id,
        s.seat_code AS seat_code,
        s.branch_id::text AS branch_id,
        s.shift_id::text AS shift_id,
        sh.name AS shift_name,
        CASE WHEN sh.start_time IS NOT NULL AND sh.end_time IS NOT NULL THEN (sh.start_time || ' - ' || sh.end_time) ELSE NULL END AS timing,
        s.zone_label AS floor_label,
        ${lastOccExpr}::text AS last_occupied_date,
        GREATEST(0, (${todayExpr} - ${lastOccExpr}))::int AS gap_days,
        COALESCE(
          sh.monthly_price_minor,
          (SELECT ROUND(AVG(shb.monthly_price_minor))::bigint
             FROM public.admin_shifts shb
            WHERE shb.library_id = s.library_id AND shb.branch_id = s.branch_id
              AND shb.active = true AND shb.deleted_at IS NULL AND shb.monthly_price_minor > 0),
          0
        )::text AS monthly_rate_minor,
        s.status::text AS seat_status,
        COALESCE(sh.currency, currency_ref.currency) AS currency,
        COUNT(*) OVER()::int AS total_count
      FROM public.admin_seats s
      CROSS JOIN tenant_tz
      CROSS JOIN currency_ref
      LEFT JOIN public.admin_shifts sh
        ON sh.id = s.shift_id AND sh.library_id = s.library_id AND sh.branch_id = s.branch_id
       AND sh.active = true AND sh.deleted_at IS NULL
      LEFT JOIN shist ON shist.seat_id = s.id AND shist.branch_id = s.branch_id
      LEFT JOIN lm ON lm.seat_id = s.id AND lm.branch_id = s.branch_id
      WHERE s.library_id = $1::uuid
        AND s.deleted_at IS NULL
        AND s.status::text IN ('FREE', 'MAINTENANCE', 'BROKEN')${seatBranchFilter}
      ORDER BY gap_days DESC,
        CASE WHEN s.seat_code ~ '[0-9]+$' THEN REGEXP_REPLACE(s.seat_code, '[0-9]+$', '') ELSE s.seat_code END ASC,
        CASE WHEN s.seat_code ~ '[0-9]+$' THEN NULLIF(REGEXP_REPLACE(s.seat_code, '^.*[^0-9]', ''), '')::numeric ELSE NULL END ASC NULLS LAST,
        s.seat_code ASC, s.id ASC
      LIMIT $${limitIdx}::int OFFSET $${offsetIdx}::int`;

    const rows = (await manager.query(sql, [...params, limit, offset])) as SeatGapSqlRow[];
    const total = rows[0]?.total_count !== undefined ? Number(rows[0].total_count) : rows.length;
    return {
      items: rows.map((row) => ManagerAccountingSeatGapReportMapper.toDomain(row)),
      total: Math.max(rows.length, total),
      page,
      limit,
    };
  }

  /**
   * Lists active waitlist enquiries scoped by libraryId and optional/forced branchId with total count.
   */
  async listMatchingLeads(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    pagination?: { page?: number; limit?: number },
  ): Promise<ManagerSeatGapLeadListResult> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND branch_id = $${params.length}::uuid`;
    }
    const page = Math.max(1, Number(pagination?.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(pagination?.limit ?? 50)));
    const offset = (page - 1) * limit;

    const [countRows, rows] = await Promise.all([
      manager.query(
        `SELECT COUNT(*)::int AS total FROM public.admin_enquiries
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND status IN ('NEW', 'VISITED', 'FOLLOW_UP')${branchFilter}`,
        params,
      ) as Promise<Array<{ total: number }>>,
      manager.query(
        `SELECT id::text AS id, name, phone,
                NULLIF(BTRIM(preferred_shift), '') AS "preferredShift",
                status, enquiry_date::text AS "enquiryDate", created_at::text AS "createdAt"
           FROM public.admin_enquiries
          WHERE library_id = $1::uuid AND deleted_at IS NULL
            AND status IN ('NEW', 'VISITED', 'FOLLOW_UP')${branchFilter}
          ORDER BY created_at DESC, id DESC
          LIMIT $${params.length + 1}::int OFFSET $${params.length + 2}::int`,
        [...params, limit, offset],
      ) as Promise<ManagerSeatGapLeadItem[]>,
    ]);

    return {
      items: rows,
      total: Number(countRows[0]?.total ?? 0),
      page,
      limit,
    };
  }
}
