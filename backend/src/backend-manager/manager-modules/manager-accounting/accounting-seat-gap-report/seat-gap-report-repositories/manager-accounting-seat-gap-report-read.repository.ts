// RESPONSIBILITY: Concern-split parameterized SQL read repository for shift seat gap report and matching waitlist leads (Rules 7, 0G, 29, 95).
// FLOW: ManagerAccountingSeatGapReportService -> ManagerAccountingSeatGapReportReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { ManagerAccountingSeatGapReportMapper } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-mappers/manager-accounting-seat-gap-report.mapper.js';
import { resolveSeatGapBusinessDate } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-repositories/manager-accounting-seat-gap-report-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerSeatGapLeadItem,
  ManagerSeatGapLeadListResult,
  ManagerSeatGapReportListResult,
  ShiftGapSqlRow,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-types/manager-accounting-seat-gap-report.types.js';

/**
 * [Scope: TENANT_DB] Read-only queries across admin_shifts, admin_members, and admin_enquiries.
 */
@Injectable()
export class ManagerAccountingSeatGapReportReadRepository {
  /**
   * Lists shift-wise capacity vs active branch-scoped occupancy and revenue gap with total count and deterministic order.
   */
  async getSeatGapReport(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    pagination?: { page?: number; limit?: number },
  ): Promise<ManagerSeatGapReportListResult> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND sh.branch_id = $${params.length}::uuid`;
    }
    const page = Math.max(1, Number(pagination?.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(pagination?.limit ?? 50)));
    const offset = (page - 1) * limit;
    const businessDate = await resolveSeatGapBusinessDate(manager, libraryId);
    const dateIdx = params.length + 1;
    const limitIdx = params.length + 2;
    const offsetIdx = params.length + 3;

    const [countRows, rows] = await Promise.all([
      manager.query(
        `SELECT COUNT(*)::int AS total FROM public.admin_shifts sh
          WHERE sh.library_id = $1::uuid AND sh.active = true AND sh.deleted_at IS NULL${branchFilter}`,
        params,
      ) as Promise<Array<{ total: number }>>,
      manager.query(
        `SELECT
          sh.id::text AS shift_id,
          sh.name AS shift_name,
          sh.branch_id::text AS branch_id,
          (sh.start_time || ' - ' || sh.end_time) AS timing,
          CASE WHEN COALESCE(seat_cap.cnt, 0) > 0 THEN seat_cap.cnt ELSE COALESCE(sh.capacity, 0) END::int AS total_capacity,
          COUNT(m.id) FILTER (
            WHERE m.deleted_at IS NULL
              AND m.status = 'ACTIVE'
              AND (m.expiry_date IS NULL OR m.expiry_date >= $${dateIdx}::date)
          )::int AS occupied_seats,
          COALESCE(unassigned.cnt, 0)::int AS unassigned_branch_seats,
          COALESCE(sh.monthly_price_minor, 0)::text AS monthly_rate_minor,
          sh.currency,
          COALESCE(sh.active, true) AS is_active
         FROM public.admin_shifts sh
         LEFT JOIN (
           SELECT library_id, branch_id, shift_id, COUNT(*)::int AS cnt
             FROM public.admin_seats
            WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text <> 'BROKEN' AND shift_id IS NOT NULL
            GROUP BY library_id, branch_id, shift_id
         ) seat_cap
           ON seat_cap.shift_id = sh.id AND seat_cap.library_id = sh.library_id AND seat_cap.branch_id = sh.branch_id
         LEFT JOIN (
           SELECT library_id, branch_id, COUNT(*)::int AS cnt
             FROM public.admin_seats
            WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text <> 'BROKEN' AND shift_id IS NULL
            GROUP BY library_id, branch_id
         ) unassigned
           ON unassigned.library_id = sh.library_id AND unassigned.branch_id = sh.branch_id
         LEFT JOIN public.admin_members m
           ON m.shift_id = sh.id AND m.library_id = sh.library_id AND m.branch_id = sh.branch_id
        WHERE sh.library_id = $1::uuid AND sh.active = true AND sh.deleted_at IS NULL${branchFilter}
        GROUP BY sh.id, sh.name, sh.branch_id, sh.start_time, sh.end_time, sh.capacity, sh.monthly_price_minor, sh.currency, sh.active, seat_cap.cnt, unassigned.cnt
        ORDER BY sh.start_time ASC, sh.id ASC
        LIMIT $${limitIdx}::int OFFSET $${offsetIdx}::int`,
        [...params, businessDate, limit, offset],
      ) as Promise<ShiftGapSqlRow[]>,
    ]);

    return {
      items: rows.map((row) => ManagerAccountingSeatGapReportMapper.toDomain(row)),
      total: Number(countRows[0]?.total ?? 0),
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
