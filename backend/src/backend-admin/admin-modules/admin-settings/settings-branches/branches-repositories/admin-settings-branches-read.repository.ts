// RESPONSIBILITY: Read repository for TENANT_DB admin_branch_settings (Rule 7, 39A).
// FLOW: AdminSettingsBranchesService -> AdminSettingsBranchesReadRepository -> PostgreSQL (admin_branch_settings, branches)

import { Injectable } from '@nestjs/common';

import {
  AdminSettingsBranchesMapper,
  type AdminSettingsBranchDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-mappers/admin-settings-branches.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminSettingsBranchDomain } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-domain/admin-settings-branches.domain.js';

@Injectable()
export class AdminSettingsBranchesReadRepository {
  constructor(private readonly mapper: AdminSettingsBranchesMapper) {}

  /**
   * [Scope: TENANT_DB] Lists branch settings for a gym/tenant.
   */
  async listByLibraryId(manager: EntityManager, libraryId: string): Promise<AdminSettingsBranchDomain[]> {
    const rows = (await manager.query(
      `SELECT b.id::text AS id,
              b.library_id::text AS library_id,
              b.id::text AS branch_id,
              b.name,
              b.code,
              b.city,
              b.address,
              b.phone,
              abs.manager_name,
              COALESCE(abs.timing_label, b.working_hours) AS timing_label,
              COALESCE(abs.total_capacity, b.capacity, 0) AS total_capacity,
              CASE
                WHEN abs.status IS NOT NULL THEN abs.status
                WHEN lower(b.status) = 'active' THEN 'ACTIVE'
                ELSE 'INACTIVE'
              END AS status,
              COALESCE(abs.updated_at, b.updated_at) AS updated_at
       FROM public.branches b
       LEFT JOIN public.admin_branch_settings abs
         ON abs.branch_id = b.id
        AND abs.library_id = b.library_id
        AND abs.deleted_at IS NULL
       WHERE b.library_id = $1::uuid AND b.deleted_at IS NULL
       ORDER BY b.created_at ASC`,
      [libraryId],
    )) as AdminSettingsBranchDbRow[];

    return rows.map((r) => this.mapper.toDomain(r));
  }

  /**
   * [Scope: TENANT_DB] Verifies that a branch exists and belongs to the tenant.
   */
  async branchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id
       FROM public.branches
       WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }
}
