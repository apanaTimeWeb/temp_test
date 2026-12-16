// RESPONSIBILITY: Read repository for TENANT_DB admin_seats (Rule 7, 39A).
// FLOW: AdminSeatsManagementService -> AdminSeatsManagementReadRepository -> PostgreSQL (admin_seats, branches)

import { Injectable } from '@nestjs/common';

import {
  AdminSeatsManagementMapper,
  type AdminSeatDbRow,
} from '@/backend-admin/admin-modules/admin-seats/seats-management/management-mappers/admin-seats-management.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminSeatsManagementDomain } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-domain/admin-seats-management.domain.js';

@Injectable()
export class AdminSeatsManagementReadRepository {
  constructor(private readonly mapper: AdminSeatsManagementMapper) {}

  /**
   * [Scope: TENANT_DB] Lists physical seats for tenant/branch with pagination and filters.
   */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    status?: string,
    page = 1,
    limit = 50,
    search?: string,
  ): Promise<{ items: AdminSeatsManagementDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND s.branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      whereSql += ` AND s.status = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      whereSql += ` AND (s.seat_code ILIKE $${idx} OR COALESCE(s.zone_label, '') ILIKE $${idx} OR COALESCE(b.name, '') ILIKE $${idx} OR COALESCE(occ.assigned_to, '') ILIKE $${idx})`;
    }

    const joinsSql = `
         FROM public.admin_seats s
         LEFT JOIN public.branches b
           ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL
         LEFT JOIN LATERAL (
           SELECT m.name AS assigned_to
           FROM public.admin_members m
           WHERE m.seat_id = s.id AND m.library_id = s.library_id AND m.branch_id = s.branch_id
             AND UPPER(m.status::text) IN ('ACTIVE', 'EXPIRING') AND m.deleted_at IS NULL
           ORDER BY m.created_at DESC
           LIMIT 1
         ) occ ON true`;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::text AS total${joinsSql}${whereSql}`,
      params,
    )) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const dataParams = [...params, safeLimit, offset];
    const limitIdx = dataParams.length - 1;
    const offsetIdx = dataParams.length;

    const rows = (await manager.query(
      `SELECT s.id::text AS id, s.library_id::text AS library_id, s.branch_id::text AS branch_id,
              b.name AS branch_name, s.seat_code, s.zone_label,
              s.shift_id::text AS shift_id, s.status, occ.assigned_to, s.maintenance_note,
              s.last_maintenance_date::text AS last_maintenance_date, s.created_at
       ${joinsSql}${whereSql}
       ORDER BY s.seat_code ASC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      dataParams,
    )) as AdminSeatDbRow[];

    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
  }

  /**
   * [Scope: TENANT_DB] Verifies whether a seat currently has an active assigned member.
   */
  async hasActiveOccupant(manager: EntityManager, libraryId: string, seatId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS occupied
       FROM public.admin_members m
       WHERE m.library_id = $1::uuid AND m.seat_id = $2::uuid
         AND UPPER(m.status::text) IN ('ACTIVE', 'EXPIRING') AND m.deleted_at IS NULL
       LIMIT 1`,
      [libraryId, seatId],
    )) as Array<{ occupied: number }>;
    return Boolean(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Verifies branch exists for tenant.
   */
  async branchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }
}
