// RESPONSIBILITY: Read repository for TENANT_DB admin_shifts (Rule 7, 39A).
// FLOW: AdminShiftsManagementService -> AdminShiftsManagementReadRepository -> PostgreSQL (admin_shifts, branches)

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

  /**
   * [Scope: TENANT_DB] Lists active shifts for tenant (optionally filtered by branchId).
   */
  async listByLibraryId(manager: EntityManager, libraryId: string, branchId?: string): Promise<AdminShiftsManagementDomain[]> {
    const rows = (await manager.query(
      branchId
        ? `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, name, start_time, end_time,
                  monthly_price_minor::text AS monthly_fee_minor, currency, capacity,
                  CASE WHEN active THEN 'ACTIVE' ELSE 'INACTIVE' END AS status, created_at
           FROM public.admin_shifts
           WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
           ORDER BY start_time ASC, name ASC`
        : `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, name, start_time, end_time,
                  monthly_price_minor::text AS monthly_fee_minor, currency, capacity,
                  CASE WHEN active THEN 'ACTIVE' ELSE 'INACTIVE' END AS status, created_at
           FROM public.admin_shifts
           WHERE library_id = $1::uuid AND deleted_at IS NULL
           ORDER BY start_time ASC, name ASC`,
      branchId ? [libraryId, branchId] : [libraryId],
    )) as AdminShiftDbRow[];

    return rows.map((r) => this.mapper.toDomain(r));
  }

  /**
   * [Scope: TENANT_DB] Checks if branch exists for tenant.
   */
  async branchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }
}
