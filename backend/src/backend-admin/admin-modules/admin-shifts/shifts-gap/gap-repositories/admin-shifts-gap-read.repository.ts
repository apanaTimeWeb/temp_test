// RESPONSIBILITY: Read-only repository computing shift capacity vs enrolled active members (Rule 7).
// FLOW: AdminShiftsGapService -> AdminShiftsGapReadRepository -> PostgreSQL (admin_shifts, admin_members)

import { Injectable } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type { AdminShiftsGapItemDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-domain/admin-shifts-gap.domain.js';

@Injectable()
export class AdminShiftsGapReadRepository {
  /**
   * [Scope: TENANT_DB] Computes shift occupancy gap across admin_shifts and admin_members with bounded pagination.
   */
  async computeShiftGaps(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    limit = 100,
    offset = 0,
  ): Promise<{ items: AdminShiftsGapItemDomain[]; total: number }> {
    const baseParams: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND s.branch_id = $2::uuid' : '';
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
       FROM public.admin_shifts s
       WHERE s.library_id = $1::uuid${branchClause} AND s.active = true AND s.deleted_at IS NULL`,
      baseParams,
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const limitIdx = baseParams.length + 1;
    const offsetIdx = baseParams.length + 2;
    const rows = (await manager.query(
      `SELECT s.id::text AS shift_id, s.branch_id::text AS branch_id, b.name AS branch_name,
              s.name AS shift_name, s.start_time, s.end_time, s.capacity, s.monthly_price_minor, s.currency,
              COUNT(m.id)::int AS occupied_seats
       FROM public.admin_shifts s
       LEFT JOIN public.branches b
         ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL
       LEFT JOIN public.admin_members m
         ON m.shift_id = s.id AND m.library_id = s.library_id AND m.branch_id = s.branch_id AND m.status = 'ACTIVE' AND m.deleted_at IS NULL
       WHERE s.library_id = $1::uuid${branchClause} AND s.active = true AND s.deleted_at IS NULL
       GROUP BY s.id, s.branch_id, b.name, s.name, s.start_time, s.end_time, s.capacity, s.monthly_price_minor, s.currency
       ORDER BY s.start_time ASC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...baseParams, limit, offset],
    )) as Array<{
      shift_id: string;
      branch_id: string;
      branch_name?: string | null;
      shift_name: string;
      start_time: string;
      end_time: string;
      capacity: number;
      monthly_price_minor?: string | number;
      currency?: string | null;
      occupied_seats: number;
    }>;

    const items = rows.map((r) => {
      const cap = Math.max(0, Number(r.capacity));
      const occ = Math.max(0, Number(r.occupied_seats));
      const vacant = Math.max(0, cap - occ);
      const pct = cap > 0 ? Math.min(100, Math.round((occ / cap) * 100)) : 0;
      return {
        shiftId: r.shift_id,
        branchId: r.branch_id,
        branchName: r.branch_name ?? null,
        shiftName: r.shift_name,
        startTime: r.start_time,
        endTime: r.end_time,
        capacity: cap,
        occupiedSeats: occ,
        vacantSeats: vacant,
        occupancyPercent: pct,
        monthlyPriceMinor: String(r.monthly_price_minor ?? '0'),
        currency: r.currency ?? 'INR',
      };
    });

    return { items, total };
  }
}
