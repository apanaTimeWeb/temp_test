// RESPONSIBILITY: Read-only repository computing shift capacity vs enrolled active members (Rule 7).
// FLOW: AdminShiftsGapService -> AdminShiftsGapReadRepository -> PostgreSQL (admin_shifts, admin_members)

import { Injectable } from '@nestjs/common';

import { AdminShiftsGapMapper } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-mappers/admin-shifts-gap.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminShiftsGapItemDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-domain/admin-shifts-gap.domain.js';
import type { AdminShiftsGapDbRow } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-types/admin-shifts-gap.types.js';

@Injectable()
export class AdminShiftsGapReadRepository {
  constructor(private readonly mapper: AdminShiftsGapMapper) {}

  /** [Scope: TENANT_DB] Computes shift occupancy gap with explicit PG enum cast and deterministic ordering. */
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
      `WITH tenant_tz AS (
         SELECT COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata') AS tz
       )
       SELECT s.id::text AS shift_id, s.branch_id::text AS branch_id, b.name AS branch_name,
              s.name AS shift_name, s.start_time, s.end_time,
              CASE
                WHEN COALESCE(s.capacity, 0) > 0 THEN
                  CASE
                    WHEN COALESCE(seat_cap.physical_cnt, 0) > 0 THEN LEAST(s.capacity, seat_cap.physical_cnt)
                    ELSE s.capacity
                  END
                ELSE COALESCE(seat_cap.physical_cnt, 0)
              END AS capacity,
              s.monthly_price_minor::text AS monthly_price_minor, s.currency,
              COUNT(m.id)::int AS occupied_seats
       FROM public.admin_shifts s
       CROSS JOIN tenant_tz
       LEFT JOIN public.branches b
         ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL
       LEFT JOIN LATERAL (
         SELECT COUNT(*) FILTER (WHERE st.shift_id = s.id)::int AS cnt,
                COUNT(*)::int AS physical_cnt
         FROM public.admin_seats st
         WHERE st.library_id = s.library_id AND st.branch_id = s.branch_id
           AND (st.shift_id IS NULL OR st.shift_id = s.id)
           AND st.deleted_at IS NULL
           AND st.status NOT IN ('MAINTENANCE'::public.admin_seats_status_enum, 'BROKEN'::public.admin_seats_status_enum)
       ) seat_cap ON true
       LEFT JOIN public.admin_members m
         ON (m.shift_id = s.id OR s.id = ANY(COALESCE(m.additional_shift_ids, ARRAY[]::uuid[])))
         AND m.library_id = s.library_id AND m.branch_id = s.branch_id
         AND m.status = 'ACTIVE'::public.admin_members_status_enum
         AND (m.expiry_date IS NULL OR m.expiry_date >= (NOW() AT TIME ZONE tenant_tz.tz)::date)
         AND m.deleted_at IS NULL
       WHERE s.library_id = $1::uuid${branchClause} AND s.active = true AND s.deleted_at IS NULL
       GROUP BY s.id, s.branch_id, b.name, s.name, s.start_time, s.end_time, s.capacity, seat_cap.cnt, seat_cap.physical_cnt, s.monthly_price_minor, s.currency
       ORDER BY s.start_time ASC, s.id ASC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...baseParams, limit, offset],
    )) as AdminShiftsGapDbRow[];

    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
  }
}
