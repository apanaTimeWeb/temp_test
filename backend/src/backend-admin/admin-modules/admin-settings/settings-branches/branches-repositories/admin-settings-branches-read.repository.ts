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
   * [Scope: TENANT_DB] Lists branch settings for a library/tenant with SQL-level branch scoping and pagination.
   */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    limit = 100,
    offset = 0,
  ): Promise<{ items: AdminSettingsBranchDomain[]; total: number }> {
    const baseParams: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND b.id = $2::uuid' : '';
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
       FROM public.branches b
       WHERE b.library_id = $1::uuid${branchClause} AND b.deleted_at IS NULL`,
      baseParams,
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const limitIdx = baseParams.length + 1;
    const offsetIdx = baseParams.length + 2;
    const rows = (await manager.query(
      `SELECT b.id::text AS id,
              b.library_id::text AS library_id,
              b.id::text AS branch_id,
              b.name,
              b.code,
              b.city,
              COALESCE(abs.address_override, b.address) AS address,
              COALESCE(abs.support_phone, b.phone) AS phone,
              COALESCE(abs.support_email, b.email) AS email,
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
       WHERE b.library_id = $1::uuid${branchClause} AND b.deleted_at IS NULL
       ORDER BY b.created_at ASC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...baseParams, limit, offset],
    )) as AdminSettingsBranchDbRow[];

    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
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
