// RESPONSIBILITY: Read repository for TENANT_DB admin_seats with enum casts, LIKE escaping, and FOR UPDATE lock.
// FLOW: AdminSeatsManagementService -> AdminSeatsManagementReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  AdminSeatsManagementMapper,
  escapeSeatLikePattern,
} from '@/backend-admin/admin-modules/admin-seats/seats-management/management-mappers/admin-seats-management.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminSeatsManagementDomain } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-domain/admin-seats-management.domain.js';
import type {
  AdminSeatDbRow,
  AdminSeatListFilter,
  AdminSeatShiftDbRow,
  AdminSeatShiftOption,
} from '@/backend-admin/admin-modules/admin-seats/seats-management/management-types/admin-seats-management.types.js';

@Injectable()
export class AdminSeatsManagementReadRepository {
  constructor(private readonly mapper: AdminSeatsManagementMapper) {}

  /** Lists physical seats for tenant/branch with active occupant join and deterministic sorting. */
  async listByLibraryId(
    manager: EntityManager,
    filter: AdminSeatListFilter,
  ): Promise<{ items: AdminSeatsManagementDomain[]; total: number }> {
    const params: unknown[] = [filter.libraryId];
    let whereSql = ` WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL`;
    if (filter.branchId) {
      params.push(filter.branchId);
      whereSql += ` AND s.branch_id = $${params.length}::uuid`;
    }
    if (filter.status) {
      params.push(filter.status);
      whereSql += ` AND s.status = $${params.length}::public.admin_seats_status_enum`;
    }
    if (filter.search) {
      params.push(`%${escapeSeatLikePattern(filter.search)}%`);
      const idx = params.length;
      whereSql += ` AND (s.seat_code ILIKE $${idx} ESCAPE '\\' OR COALESCE(s.zone_label, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(b.name, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(occ.assigned_to, '') ILIKE $${idx} ESCAPE '\\')`;
    }

    const joinsSql = `
         FROM public.admin_seats s
         LEFT JOIN public.branches b
           ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL
         LEFT JOIN LATERAL (
           SELECT m.name AS assigned_to
             FROM public.admin_members m
            WHERE m.seat_id = s.id AND m.library_id = s.library_id AND m.branch_id = s.branch_id
              AND m.status = 'ACTIVE'::public.admin_members_status_enum
              AND m.deleted_at IS NULL
            ORDER BY m.created_at DESC, m.id DESC
            LIMIT 1
         ) occ ON true`;

    const countRows = (await manager.query(`SELECT COUNT(*)::text AS total${joinsSql}${whereSql}`, params)) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(filter.limit)), 100);
    const offset = (Math.max(1, Math.trunc(filter.page)) - 1) * safeLimit;
    const dataParams = [...params, safeLimit, offset];

    const rows = (await manager.query(
      `SELECT s.id::text AS id, s.library_id::text AS library_id, s.branch_id::text AS branch_id,
              b.name AS branch_name, s.seat_code, s.zone_label,
              s.shift_id::text AS shift_id, s.status::text AS status, occ.assigned_to, s.maintenance_note,
              s.last_maintenance_date::text AS last_maintenance_date, s.created_at
       ${joinsSql}${whereSql}
       ORDER BY
         CASE WHEN s.seat_code ~ '[0-9]+$' THEN REGEXP_REPLACE(s.seat_code, '[0-9]+$', '') ELSE s.seat_code END ASC,
         CASE WHEN s.seat_code ~ '[0-9]+$' THEN LENGTH(REGEXP_REPLACE(s.seat_code, '^.*[^0-9]', '')) ELSE 0 END ASC,
         s.seat_code ASC, s.id ASC
       LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
      dataParams,
    )) as AdminSeatDbRow[];

    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
  }

  /** Locks an active seat row with FOR UPDATE inside a transaction. */
  async findForUpdate(manager: EntityManager, libraryId: string, seatId: string, branchId?: string): Promise<AdminSeatDbRow | null> {
    const rows = (await manager.query(
      `SELECT s.id::text AS id, s.library_id::text AS library_id, s.branch_id::text AS branch_id,
              s.seat_code, s.zone_label, s.shift_id::text AS shift_id, s.status::text AS status,
              s.maintenance_note, s.last_maintenance_date::text AS last_maintenance_date, s.created_at
         FROM public.admin_seats s
        WHERE s.library_id = $1::uuid AND s.id = $2::uuid
          AND ($3::uuid IS NULL OR s.branch_id = $3::uuid) AND s.deleted_at IS NULL
        FOR UPDATE OF s`,
      [libraryId, seatId, branchId ?? null],
    )) as AdminSeatDbRow[];
    return rows[0] ?? null;
  }

  /** Checks whether a seat currently has an active assigned member. */
  async hasActiveOccupant(manager: EntityManager, libraryId: string, seatId: string, branchId?: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS occupied
         FROM public.admin_members m
        WHERE m.library_id = $1::uuid AND m.seat_id = $2::uuid
          AND ($3::uuid IS NULL OR m.branch_id = $3::uuid)
          AND m.status = 'ACTIVE'::public.admin_members_status_enum
          AND m.deleted_at IS NULL
        LIMIT 1`,
      [libraryId, seatId, branchId ?? null],
    )) as Array<{ occupied: number }>;
    return Boolean(rows[0]);
  }

  /** Checks whether branch belongs to tenant library. */
  async branchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  /** Lists active tenant-scoped shifts from public.admin_shifts for seat shift assignment. */
  async listShiftsByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<AdminSeatShiftOption[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS branch_id, name, start_time, end_time
         FROM public.admin_shifts
        WHERE library_id = $1::uuid
          AND ($2::uuid IS NULL OR branch_id = $2::uuid)
          AND active = true
          AND deleted_at IS NULL
        ORDER BY branch_id ASC, start_time ASC, name ASC, id ASC`,
      [libraryId, branchId ?? null],
    )) as AdminSeatShiftDbRow[];
    return rows.map((r) => ({
      id: r.id,
      branchId: r.branch_id,
      name: r.name,
      startTime: r.start_time,
      endTime: r.end_time,
    }));
  }

  /** Checks whether optional shift belongs to tenant library and optional branch. */
  async shiftExists(manager: EntityManager, libraryId: string, shiftId: string, branchId?: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.admin_shifts
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, shiftId, branchId ?? null],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }
}
