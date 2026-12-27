// RESPONSIBILITY: Parameterized read-only SQL repository calculating vacant/maintenance seat gap days & estimated revenue loss (Rule 7, Rule 71, Rule 89, Rule 92).
// FLOW: AdminAccountingSeatGapReportService -> AdminAccountingSeatGapReportRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  ADMIN_ACCOUNTING_SEAT_GAP_DEFAULT_CURRENCY,
  ADMIN_ACCOUNTING_SEAT_GAP_DEFAULT_TIMEZONE,
  AdminSeatGapDbStatus,
  AdminSeatGapReportStatus,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-constants/admin-accounting-seat-gap-report.constants.js';
import {
  AdminAccountingSeatGapReportMapper,
  escapeLikePattern,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-mappers/admin-accounting-seat-gap-report.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminAccountingSeatGapRangePreset,
  AdminAccountingSeatGapStatus,
  AdminAccountingSeatGapSummaryDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-domain/admin-accounting-seat-gap-report.domain.js';
import type { SeatGapSqlRow } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-types/admin-accounting-seat-gap-report.types.js';

@Injectable()
export class AdminAccountingSeatGapReportRepository {
  /**
   * [Scope: TENANT_DB] Computes seat gap days & estimated revenue loss using tenant business timezone (Rule 71).
   * All dynamic search/shift filters escape LIKE wildcards and bind parameters safely (Rule 92).
   */
  async getSeatGapReport(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    shiftName?: string,
    statusFilter?: AdminAccountingSeatGapStatus,
    search?: string,
    startDate?: string,
    endDate?: string,
    range?: AdminAccountingSeatGapRangePreset,
    limit = 500,
    offset = 0,
  ): Promise<AdminAccountingSeatGapSummaryDomain> {
    const params: unknown[] = [
      libraryId,
      ADMIN_ACCOUNTING_SEAT_GAP_DEFAULT_TIMEZONE,
      ADMIN_ACCOUNTING_SEAT_GAP_DEFAULT_CURRENCY,
    ];
    const todayExpr = `(NOW() AT TIME ZONE tenant_tz.tz)::date`;
    const activeExpiryExpr = `LEAST(lm.max_expiry_date::date, ${todayExpr})`;
    const historyReleasedExpr = `LEAST(shist.max_released_date::date, ${todayExpr})`;
    const lastOccExpr = `CASE WHEN s.status::text IN ('MAINTENANCE', 'BROKEN') AND s.last_maintenance_date IS NOT NULL THEN LEAST(s.last_maintenance_date::date, ${todayExpr}) ELSE COALESCE(GREATEST(${activeExpiryExpr}, ${historyReleasedExpr}), (s.created_at AT TIME ZONE tenant_tz.tz)::date) END`;
    let gapEndExpr = todayExpr;
    let gapStartExpr = lastOccExpr;
    let endDateParam: string | null = null;
    if (endDate) {
      params.push(endDate);
      endDateParam = `$${params.length}::date`;
      gapEndExpr = `LEAST(${endDateParam}, ${todayExpr})`;
    }
    if (startDate) {
      params.push(startDate);
      gapStartExpr = `GREATEST($${params.length}::date, ${lastOccExpr})`;
    } else if (range) {
      // PostgreSQL date_trunc('week', date) is ISO-8601 Monday-start; evaluated in tenant_tz.
      const presetStartExpr =
        range === 'today' ? todayExpr
          : range === 'week' ? `date_trunc('week', ${todayExpr}::timestamp)::date`
            : range === 'month' ? `date_trunc('month', ${todayExpr}::timestamp)::date`
              : `(${todayExpr} - 29)`;
      gapStartExpr = `GREATEST(${presetStartExpr}, ${lastOccExpr})`;
    }
    const inclusiveGap = Boolean(startDate || range);

    const allowedStatuses =
      statusFilter === AdminSeatGapReportStatus.VACANT
        ? [AdminSeatGapDbStatus.FREE]
        : statusFilter === AdminSeatGapReportStatus.MAINTENANCE
          ? [AdminSeatGapDbStatus.MAINTENANCE, AdminSeatGapDbStatus.BROKEN]
          : [AdminSeatGapDbStatus.FREE, AdminSeatGapDbStatus.MAINTENANCE, AdminSeatGapDbStatus.BROKEN];
    params.push(allowedStatuses);
    const statusParam = `$${params.length}::text[]`;

    let branchParam: string | null = null;
    if (branchId) {
      params.push(branchId);
      branchParam = `$${params.length}::uuid`;
    }

    let sql = `
      WITH tenant_tz AS (
        SELECT COALESCE(
          (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
          $2::text
        ) AS tz
      ),
      currency_ref AS (
        SELECT COALESCE(
          (SELECT MAX(sh0.currency) FROM public.admin_shifts sh0 WHERE sh0.library_id = $1::uuid AND sh0.deleted_at IS NULL),
          (SELECT MAX(p.currency) FROM public.admin_payments p WHERE p.library_id = $1::uuid AND p.deleted_at IS NULL),
          $3::text
        ) AS currency
      ),
      shist AS (
        SELECT h.seat_id, h.branch_id,
               MAX(COALESCE(h.occupied_till, (h.updated_at AT TIME ZONE tenant_tz.tz)::date)) AS max_released_date
          FROM public.manager_seat_allocation_history h
         CROSS JOIN tenant_tz
         WHERE h.library_id = $1::uuid
           AND h.deleted_at IS NULL
           AND h.status::text IN ('RELEASED', 'COMPLETED')${branchParam ? `\n           AND h.branch_id = ${branchParam}` : ''}
         GROUP BY h.seat_id, h.branch_id
      )
      SELECT
        s.id AS seat_id,
        s.seat_code,
        s.branch_id,
        b.name AS branch_name,
        s.shift_id,
        sh.name AS shift_name,
        s.zone_label AS floor_label,
        ${lastOccExpr}::text AS last_occupied_date,
        GREATEST(0, (${gapEndExpr} - ${gapStartExpr})${inclusiveGap ? ' + 1' : ''})::int AS gap_days,
        COALESCE(
          sh.monthly_price_minor,
          (SELECT ROUND(AVG(shb.monthly_price_minor))::bigint FROM public.admin_shifts shb WHERE shb.library_id = s.library_id AND shb.branch_id = s.branch_id AND shb.active = true AND shb.deleted_at IS NULL AND shb.monthly_price_minor > 0),
          0
        )::text AS monthly_price_minor,
        s.status AS seat_status,
        COALESCE(sh.currency, currency_ref.currency) AS currency,
        COUNT(*) OVER()::int AS total_count
      FROM public.admin_seats s
      CROSS JOIN tenant_tz
      CROSS JOIN currency_ref
      LEFT JOIN public.branches b ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL
      LEFT JOIN public.admin_shifts sh ON sh.id = s.shift_id AND sh.library_id = s.library_id AND sh.branch_id = s.branch_id AND sh.active = true AND sh.deleted_at IS NULL
      LEFT JOIN shist ON shist.seat_id = s.id AND shist.branch_id = s.branch_id
      LEFT JOIN (
        SELECT seat_id, branch_id, MAX(expiry_date) AS max_expiry_date
          FROM public.admin_members
         CROSS JOIN tenant_tz
         WHERE library_id = $1::uuid
           AND deleted_at IS NULL
           AND seat_id IS NOT NULL
           AND (status::text IN ('EXPIRED', 'SUSPENDED', 'BLOCKED', 'LEFT', 'ALUMNI', 'INACTIVE') OR expiry_date < ${todayExpr})
           AND expiry_date <= ${todayExpr}${branchParam ? `\n           AND branch_id = ${branchParam}` : ''}
         GROUP BY seat_id, branch_id
      ) lm ON lm.seat_id = s.id AND lm.branch_id = s.branch_id
      WHERE s.library_id = $1::uuid
        AND s.deleted_at IS NULL
        AND s.status::text = ANY(${statusParam})
    `;

    if (branchParam) {
      sql += ` AND s.branch_id = ${branchParam}`;
    }
    if (shiftName) {
      params.push(shiftName.toLowerCase());
      const eqParam = `$${params.length}`;
      params.push(`${escapeLikePattern(shiftName.toLowerCase())} %`);
      const likeParam = `$${params.length}`;
      sql += ` AND (LOWER(COALESCE(sh.name, '')) = ${eqParam} OR LOWER(COALESCE(sh.name, '')) LIKE ${likeParam} ESCAPE '\\')`;
    }
    if (search?.trim()) {
      params.push(`%${escapeLikePattern(search.trim())}%`);
      const p = `$${params.length}`;
      sql += ` AND (s.seat_code ILIKE ${p} ESCAPE '\\' OR COALESCE(s.zone_label, '') ILIKE ${p} ESCAPE '\\' OR COALESCE(sh.name, 'Unassigned') ILIKE ${p} ESCAPE '\\' OR COALESCE(b.name, '') ILIKE ${p} ESCAPE '\\')`;
    }
    if (endDateParam) sql += ` AND ${lastOccExpr} <= ${endDateParam}`;

    const safeLimit = Math.min(500, Math.max(1, Math.trunc(Number(limit) || 500)));
    const safeOffset = Math.max(0, Math.trunc(Number(offset) || 0));
    params.push(safeLimit, safeOffset);
    sql += ` ORDER BY gap_days DESC, s.seat_code ASC, s.id ASC LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const rawRows = (await manager.query(sql, params)) as SeatGapSqlRow[];
    return AdminAccountingSeatGapReportMapper.toDomain(rawRows, safeOffset);
  }
}
