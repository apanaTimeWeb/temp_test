// RESPONSIBILITY: Parameterized SQL repository computing shift-wise seat capacity vs occupancy revenue gap.
// FLOW: ManagerAccountingSeatGapReportService -> ManagerAccountingSeatGapReportRepository -> PostgreSQL (admin_shifts, admin_members)

import { Injectable } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type { ManagerSeatGapReportRowDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-domain/manager-accounting-seat-gap-report.domain.js';

interface ShiftGapSqlRow {
  shift_id: string;
  shift_name: string;
  branch_id: string;
  timing: string;
  total_capacity: number;
  occupied_seats: number;
  monthly_rate_minor: string;
  currency: string;
}

/**
 * [Scope: TENANT_DB] manager-accounting-seat-gap-report.repository implementation.
 */
@Injectable()
export class ManagerAccountingSeatGapReportRepository {
  async getSeatGapReport(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    pagination?: { page?: number; limit?: number },
  ): Promise<ManagerSeatGapReportRowDomain[]> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND sh.branch_id = $${params.length}::uuid`;
    }

    const page = Math.max(1, pagination?.page ?? 1);
    const limit = Math.min(100, Math.max(1, pagination?.limit ?? 50));
    const offset = (page - 1) * limit;
    params.push(limit, offset);

    const rows = (await manager.query(
      `SELECT
        sh.id AS shift_id,
        sh.name AS shift_name,
        sh.branch_id,
        (sh.start_time || ' - ' || sh.end_time) AS timing,
        COALESCE(sh.capacity, 0)::int AS total_capacity,
        COUNT(m.id) FILTER (WHERE m.deleted_at IS NULL AND m.status = 'ACTIVE')::int AS occupied_seats,
        COALESCE(sh.monthly_price_minor, 0)::text AS monthly_rate_minor,
        sh.currency
       FROM public.admin_shifts sh
       LEFT JOIN public.admin_members m ON m.shift_id = sh.id AND m.library_id = sh.library_id
      WHERE sh.library_id = $1::uuid AND sh.deleted_at IS NULL${branchFilter}
      GROUP BY sh.id, sh.name, sh.branch_id, sh.start_time, sh.end_time, sh.capacity, sh.monthly_price_minor, sh.currency
      ORDER BY sh.start_time ASC
      LIMIT $${params.length - 1}::int OFFSET $${params.length}::int`,
      params,
    )) as ShiftGapSqlRow[];

    return rows.map((row) => {
      const vacantSeats = Math.max(0, row.total_capacity - row.occupied_seats);
      const occupancyPct = row.total_capacity > 0 ? Math.min(100, Math.round((row.occupied_seats / row.total_capacity) * 100)) : 0;
      const parsedRate = Number(row.monthly_rate_minor);
      const rate = Number.isFinite(parsedRate) ? parsedRate : 0;
      const actualRevenueMinor = row.occupied_seats * rate;
      const potentialRevenueMinor = row.total_capacity * rate;
      const revenueGapMinor = Math.max(0, potentialRevenueMinor - actualRevenueMinor);

      return {
        shiftId: row.shift_id,
        shiftName: row.shift_name,
        branchId: row.branch_id,
        timing: row.timing,
        totalCapacity: row.total_capacity,
        occupiedSeats: row.occupied_seats,
        vacantSeats,
        occupancyPct,
        monthlyRateMinor: rate,
        actualRevenueMinor,
        potentialRevenueMinor,
        revenueGapMinor,
        currency: row.currency || 'INR',
      };
    });
  }

  async listMatchingLeads(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    pagination?: { page?: number; limit?: number },
  ): Promise<Array<{
    id: string;
    name: string;
    phone: string;
    preferredShift: string;
    status: string;
    enquiryDate: string | null;
    createdAt: string;
  }>> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND branch_id = $${params.length}::uuid`;
    }
    const page = Math.max(1, pagination?.page ?? 1);
    const limit = Math.min(100, Math.max(1, pagination?.limit ?? 50));
    const offset = (page - 1) * limit;
    params.push(limit, offset);

    return (await manager.query(
      `SELECT
        id, name, phone,
        COALESCE(preferred_shift, 'Morning') AS "preferredShift",
        status,
        enquiry_date::text AS "enquiryDate",
        created_at::text AS "createdAt"
       FROM public.admin_enquiries
      WHERE library_id = $1::uuid AND deleted_at IS NULL
        AND status IN ('NEW', 'VISITED', 'FOLLOW_UP')${branchFilter}
      ORDER BY created_at DESC
      LIMIT $${params.length - 1}::int OFFSET $${params.length}::int`,
      params,
    )) as Array<{
      id: string;
      name: string;
      phone: string;
      preferredShift: string;
      status: string;
      enquiryDate: string | null;
      createdAt: string;
    }>;
  }
}
