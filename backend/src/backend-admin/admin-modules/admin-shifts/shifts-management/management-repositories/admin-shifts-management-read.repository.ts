// RESPONSIBILITY: Read repository for TENANT_DB admin_shifts with row locks and PG enum casts (Rule 7, 39A).
// FLOW: AdminShiftsManagementService -> AdminShiftsManagementReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  AdminShiftsManagementMapper,
  type AdminShiftDbRow,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-mappers/admin-shifts-management.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminShiftsManagementDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-domain/admin-shifts-management.domain.js';

@Injectable()
export class AdminShiftsManagementReadRepository {
  constructor(private readonly mapper: AdminShiftsManagementMapper) {}

  /** [Scope: TENANT_DB] Lists shifts for tenant/branch with deterministic ordering and active member occupancy. */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    limit = 100,
    offset = 0,
  ): Promise<{ items: AdminShiftsManagementDomain[]; total: number }> {
    const baseParams: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND s.branch_id = $2::uuid' : '';
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
       FROM public.admin_shifts s
       WHERE s.library_id = $1::uuid${branchClause} AND s.deleted_at IS NULL`,
      baseParams,
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const limitIdx = baseParams.length + 1;
    const offsetIdx = baseParams.length + 2;
    const rows = (await manager.query(
      `SELECT s.id::text AS id, s.library_id::text AS library_id, s.branch_id::text AS branch_id,
              b.name AS branch_name, s.name, s.start_time, s.end_time,
              s.monthly_price_minor::text AS monthly_fee_minor, s.currency, s.capacity,
              COUNT(m.id)::int AS occupancy,
              CASE WHEN s.active THEN 'ACTIVE' ELSE 'INACTIVE' END AS status, s.created_at
       FROM public.admin_shifts s
       LEFT JOIN public.branches b
         ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL
       LEFT JOIN public.admin_members m
         ON (m.shift_id = s.id OR s.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
         AND m.library_id = s.library_id AND m.branch_id = s.branch_id
         AND m.status = 'ACTIVE'::public.admin_members_status_enum AND m.deleted_at IS NULL
       WHERE s.library_id = $1::uuid${branchClause} AND s.deleted_at IS NULL
       GROUP BY s.id, s.library_id, s.branch_id, b.name, s.name, s.start_time, s.end_time,
                s.monthly_price_minor, s.currency, s.capacity, s.active, s.created_at
       ORDER BY s.start_time ASC, s.name ASC, s.id ASC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...baseParams, limit, offset],
    )) as AdminShiftDbRow[];

    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
  }

  /** [Scope: TENANT_DB] Locks and fetches a shift row inside a write transaction. */
  async findByIdForUpdate(
    manager: EntityManager,
    libraryId: string,
    shiftId: string,
    branchId?: string,
  ): Promise<AdminShiftsManagementDomain | null> {
    const rows = (await manager.query(
      `SELECT s.id::text AS id, s.library_id::text AS library_id, s.branch_id::text AS branch_id,
              (SELECT b.name FROM public.branches b WHERE b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
              s.name, s.start_time, s.end_time, s.monthly_price_minor::text AS monthly_fee_minor,
              s.currency, s.capacity,
              (SELECT COUNT(*)::int FROM public.admin_members m
                WHERE (m.shift_id = s.id OR s.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
                  AND m.library_id = s.library_id AND m.branch_id = s.branch_id
                  AND m.status = 'ACTIVE'::public.admin_members_status_enum AND m.deleted_at IS NULL) AS occupancy,
              CASE WHEN s.active THEN 'ACTIVE' ELSE 'INACTIVE' END AS status, s.created_at
       FROM public.admin_shifts s
       WHERE s.library_id = $1::uuid AND s.id = $2::uuid AND ($3::uuid IS NULL OR s.branch_id = $3::uuid) AND s.deleted_at IS NULL
       FOR UPDATE OF s`,
      [libraryId, shiftId, branchId ?? null],
    )) as AdminShiftDbRow[];
    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /** [Scope: TENANT_DB] Checks if branch exists for tenant. */
  async branchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  /** [Scope: TENANT_DB] Checks for an active non-Full-Day shift in the same branch with overlapping time window. */
  async findOverlappingShift(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    startTime: string,
    endTime: string,
    name: string,
    excludeShiftId?: string,
  ): Promise<{ id: string; name: string; startTime: string; endTime: string } | null> {
    const isFullDay = (n: string, s: string, e: string) =>
      /\bfull[\s_-]*day\b/i.test(n) || (s === '00:00' && e === '23:59');
    if (isFullDay(name, startTime, endTime)) return null;
    const toMins = (t: string) => {
      const [h = 0, m = 0] = t.split(':').map(Number);
      return h * 60 + m;
    };
    const toRanges = (s: string, e: string): Array<[number, number]> => {
      const sm = toMins(s);
      const em = toMins(e);
      if (em > sm) return [[sm, em]];
      return [[sm, 1440], [0, em]];
    };
    const targetRanges = toRanges(startTime, endTime);
    const rows = (await manager.query(
      `SELECT id::text AS id, name, start_time, end_time
         FROM public.admin_shifts
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND active = true AND deleted_at IS NULL
          AND ($3::uuid IS NULL OR id <> $3::uuid)`,
      [libraryId, branchId, excludeShiftId ?? null],
    )) as Array<{ id: string; name: string; start_time: string; end_time: string }>;
    for (const row of rows) {
      if (isFullDay(row.name, row.start_time, row.end_time)) continue;
      const existingRanges = toRanges(row.start_time, row.end_time);
      const overlaps = targetRanges.some(([as, ae]) => existingRanges.some(([bs, be]) => as < be && bs < ae));
      if (overlaps) return { id: row.id, name: row.name, startTime: row.start_time, endTime: row.end_time };
    }
    return null;
  }

  /** [Scope: TENANT_DB] Checks if any active member is currently assigned to the shift. */
  async hasActiveMembers(manager: EntityManager, libraryId: string, shiftId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS found
       FROM public.admin_members
       WHERE library_id = $1::uuid
         AND (shift_id = $2::uuid OR $2::uuid = ANY(COALESCE(additional_shift_ids, '{}'::uuid[])))
         AND status = 'ACTIVE'::public.admin_members_status_enum AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId, shiftId],
    )) as Array<{ found: number }>;
    return Boolean(rows[0]);
  }
}
