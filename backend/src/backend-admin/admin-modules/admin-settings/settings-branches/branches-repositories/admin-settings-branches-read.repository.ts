// RESPONSIBILITY: Read repository for TENANT_DB admin_branch_settings (Rule 7, 39A).
// FLOW: Service -> Repository -> TenantDB
import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { AdminSettingsBranchDomain } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-domain/admin-settings-branches.domain.js';
import {
  AdminSettingsBranchesMapper,
  type AdminSettingsBranchDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-mappers/admin-settings-branches.mapper.js';

@Injectable()
export class AdminSettingsBranchesReadRepository {
  constructor(private readonly mapper: AdminSettingsBranchesMapper) {}

  /**
   * [Scope: TENANT_DB] Lists branch settings for a gym/tenant.
   */
  async listByGymId(manager: EntityManager, gymId: string): Promise<AdminSettingsBranchDomain[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id,
              manager_name, timing_label, total_capacity, status, updated_at
       FROM public.admin_branch_settings
       WHERE gym_id = $1::uuid AND deleted_at IS NULL
       ORDER BY created_at ASC`,
      [gymId],
    )) as AdminSettingsBranchDbRow[];

    return rows.map((r) => this.mapper.toDomain(r));
  }

  /**
   * [Scope: TENANT_DB] Verifies that a branch exists and belongs to the tenant.
   */
  async branchExists(manager: EntityManager, gymId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id
       FROM public.branches
       WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
       LIMIT 1`,
      [gymId, branchId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }
}
