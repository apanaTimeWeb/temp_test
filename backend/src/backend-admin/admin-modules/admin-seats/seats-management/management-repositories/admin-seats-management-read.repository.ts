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
   * [Scope: TENANT_DB] Lists physical seats for tenant/branch.
   */
  async listByLibraryId(manager: EntityManager, libraryId: string, branchId?: string): Promise<AdminSeatsManagementDomain[]> {
    const rows = (await manager.query(
      branchId
        ? `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, seat_code, zone_label,
                  shift_id::text AS shift_id, status, maintenance_note,
                  last_maintenance_date::text AS last_maintenance_date, created_at
           FROM public.admin_seats
           WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
           ORDER BY seat_code ASC`
        : `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, seat_code, zone_label,
                  shift_id::text AS shift_id, status, maintenance_note,
                  last_maintenance_date::text AS last_maintenance_date, created_at
           FROM public.admin_seats
           WHERE library_id = $1::uuid AND deleted_at IS NULL
           ORDER BY seat_code ASC`,
      branchId ? [libraryId, branchId] : [libraryId],
    )) as AdminSeatDbRow[];

    return rows.map((r) => this.mapper.toDomain(r));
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
