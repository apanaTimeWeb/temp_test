// RESPONSIBILITY: Read-only repository computing shift capacity vs enrolled active members (Rule 7).
// FLOW: AdminShiftsGapService -> AdminShiftsGapReadRepository -> PostgreSQL (admin_shifts, admin_members)

import { Injectable } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type { AdminShiftsGapItemDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-domain/admin-shifts-gap.domain.js';

@Injectable()
export class AdminShiftsGapReadRepository {
  /**
   * [Scope: TENANT_DB] Computes shift occupancy gap across admin_shifts and admin_members.
   */
  async computeShiftGaps(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<AdminShiftsGapItemDomain[]> {
    const rows = (await manager.query(
      branchId
        ? `SELECT s.id::text AS shift_id, s.branch_id::text AS branch_id, s.name AS shift_name,
                  s.start_time, s.end_time, s.capacity,
                  COUNT(m.id)::int AS occupied_seats
           FROM public.admin_shifts s
           LEFT JOIN public.admin_members m
             ON m.shift_id = s.id AND m.library_id = s.library_id AND m.status = 'ACTIVE' AND m.deleted_at IS NULL
           WHERE s.library_id = $1::uuid AND s.branch_id = $2::uuid AND s.deleted_at IS NULL
           GROUP BY s.id, s.branch_id, s.name, s.start_time, s.end_time, s.capacity
           ORDER BY s.start_time ASC`
        : `SELECT s.id::text AS shift_id, s.branch_id::text AS branch_id, s.name AS shift_name,
                  s.start_time, s.end_time, s.capacity,
                  COUNT(m.id)::int AS occupied_seats
           FROM public.admin_shifts s
           LEFT JOIN public.admin_members m
             ON m.shift_id = s.id AND m.library_id = s.library_id AND m.status = 'ACTIVE' AND m.deleted_at IS NULL
           WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL
           GROUP BY s.id, s.branch_id, s.name, s.start_time, s.end_time, s.capacity
           ORDER BY s.start_time ASC`,
      branchId ? [libraryId, branchId] : [libraryId],
    )) as Array<{
      shift_id: string;
      branch_id: string;
      shift_name: string;
      start_time: string;
      end_time: string;
      capacity: number;
      occupied_seats: number;
    }>;

    return rows.map((r) => {
      const cap = Math.max(0, Number(r.capacity));
      const occ = Math.max(0, Number(r.occupied_seats));
      const vacant = Math.max(0, cap - occ);
      const pct = cap > 0 ? Math.min(100, Math.round((occ / cap) * 100)) : 0;
      return {
        shiftId: r.shift_id,
        branchId: r.branch_id,
        shiftName: r.shift_name,
        startTime: r.start_time,
        endTime: r.end_time,
        capacity: cap,
        occupiedSeats: occ,
        vacantSeats: vacant,
        occupancyPercent: pct,
      };
    });
  }
}
