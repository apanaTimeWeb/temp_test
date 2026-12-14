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
    let whereSql = ` WHERE library_id = $1::uuid AND deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      whereSql += ` AND status = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      whereSql += ` AND (seat_code ILIKE $${idx} OR COALESCE(zone_label, '') ILIKE $${idx})`;
    }

    const countRows = (await manager.query(
      `SELECT COUNT(*)::text AS total FROM public.admin_seats${whereSql}`,
      params,
    )) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const dataParams = [...params, safeLimit, offset];
    const limitIdx = dataParams.length - 1;
    const offsetIdx = dataParams.length;

    const rows = (await manager.query(
      `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, seat_code, zone_label,
              shift_id::text AS shift_id, status, maintenance_note,
              last_maintenance_date::text AS last_maintenance_date, created_at
       FROM public.admin_seats${whereSql}
       ORDER BY seat_code ASC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      dataParams,
    )) as AdminSeatDbRow[];

    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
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
