// RESPONSIBILITY: Parameterized SQL repository calculating vacant/maintenance seat gap days & estimated revenue loss.
// FLOW: AdminAccountingSeatGapReportService -> AdminAccountingSeatGapReportRepository -> PostgreSQL (admin_members, admin_seats, branches, admin_shifts)

import { Injectable } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type {
  AdminAccountingSeatGapRowDomain,
  AdminAccountingSeatGapStatus,
  AdminAccountingSeatGapSummaryDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-domain/admin-accounting-seat-gap-report.domain.js';

interface SeatGapSqlRow {
  seat_id: string;
  seat_code: string;
  branch_id: string;
  branch_name: string | null;
  shift_id: string | null;
  shift_name: string | null;
  floor_label: string | null;
  last_occupied_date: string | null;
  gap_days: number;
  monthly_price_minor: string | null;
  seat_status: string;
}

/**
 * [Scope: TENANT_DB] admin-accounting-seat-gap-report.repository implementation.
 */
@Injectable()
export class AdminAccountingSeatGapReportRepository {
  async getSeatGapReport(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    shiftName?: string,
    statusFilter?: AdminAccountingSeatGapStatus,
  ): Promise<AdminAccountingSeatGapSummaryDomain> {
    const params: unknown[] = [libraryId];
    let sql = `
      SELECT
        s.id AS seat_id,
        s.seat_code,
        s.branch_id,
        b.name AS branch_name,
        s.shift_id,
        sh.name AS shift_name,
        s.zone_label AS floor_label,
        COALESCE(
          (SELECT MAX(m.expiry_date)::text
             FROM public.admin_members m
            WHERE m.library_id = s.library_id
              AND m.branch_id = s.branch_id
              AND m.seat_id = s.id
              AND m.deleted_at IS NULL),
          s.updated_at::date::text
        ) AS last_occupied_date,
        GREATEST(
          0,
          (CURRENT_DATE - COALESCE(
            (SELECT MAX(m.expiry_date)::date
               FROM public.admin_members m
              WHERE m.library_id = s.library_id
                AND m.branch_id = s.branch_id
                AND m.seat_id = s.id
                AND m.deleted_at IS NULL),
            s.updated_at::date
          ))
        )::int AS gap_days,
        COALESCE(sh.monthly_price_minor, 0)::text AS monthly_price_minor,
        s.status AS seat_status
      FROM public.admin_seats s
      LEFT JOIN public.branches b ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL
      LEFT JOIN public.admin_shifts sh ON sh.id = s.shift_id AND sh.library_id = s.library_id AND sh.branch_id = s.branch_id AND sh.deleted_at IS NULL
      WHERE s.library_id = $1::uuid
        AND s.deleted_at IS NULL
        AND s.status IN ('FREE', 'MAINTENANCE', 'BROKEN')
    `;

    if (branchId) {
      params.push(branchId);
      sql += ` AND s.branch_id = $${params.length}::uuid`;
    }
    if (shiftName) {
      params.push(shiftName);
      sql += ` AND LOWER(COALESCE(sh.name, '')) = LOWER($${params.length})`;
    }
    if (statusFilter === 'vacant') {
      sql += ` AND s.status = 'FREE'`;
    } else if (statusFilter === 'maintenance') {
      sql += ` AND s.status IN ('MAINTENANCE', 'BROKEN')`;
    }

    sql += ` ORDER BY gap_days DESC, s.seat_code ASC`;

    const rawRows = (await manager.query(sql, params)) as SeatGapSqlRow[];

    let vacantSeats = 0;
    let maintenanceSeats = 0;
    let totalLoss = 0n;

    const rows: AdminAccountingSeatGapRowDomain[] = rawRows.map((row) => {
      const normalizedStatus: AdminAccountingSeatGapStatus =
        row.seat_status === 'FREE' ? 'vacant' : 'maintenance';
      if (normalizedStatus === 'vacant') vacantSeats += 1;
      else maintenanceSeats += 1;

      const monthlyMinor = BigInt(row.monthly_price_minor ?? '0');
      const dailyMinor = monthlyMinor > 0n ? monthlyMinor / 30n : 0n;
      const lossMinor = dailyMinor * BigInt(Math.max(0, row.gap_days));
      totalLoss += lossMinor;

      return {
        seatId: row.seat_id,
        seatCode: row.seat_code,
        branchId: row.branch_id,
        branchName: row.branch_name ?? 'Branch',
        shiftId: row.shift_id,
        shiftName: row.shift_name ?? 'Unassigned',
        floorLabel: row.floor_label,
        lastOccupiedDate: row.last_occupied_date,
        gapDays: row.gap_days,
        estimatedDailyRateMinor: dailyMinor.toString(),
        revenueLossMinor: lossMinor.toString(),
        status: normalizedStatus,
      };
    });

    return {
      totalGapSeats: rows.length,
      vacantSeats,
      maintenanceSeats,
      totalRevenueLossMinor: totalLoss.toString(),
      currency: 'INR',
      rows,
    };
  }
}
