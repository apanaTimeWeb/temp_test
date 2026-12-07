// RESPONSIBILITY: Read repository for TENANT_DB admin_branch_settings (Rule 7, 39A).
import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { AdminSettingsBranchDomain } from '../branches-domain/admin-settings-branches.domain.ts';
import {
  AdminSettingsBranchesMapper,
  type AdminSettingsBranchDbRow,
} from '../branches-mappers/admin-settings-branches.mapper.ts';

@Injectable()
export class AdminSettingsBranchesReadRepository {
  constructor(private readonly mapper: AdminSettingsBranchesMapper) {}

  /**
   * [Scope: TENANT_DB] Lists branch settings for a gym/tenant.
   */
  async listByGymId(manager: EntityManager, gymId: string): Promise<AdminSettingsBranchDomain[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, gym_id::text AS gym_id, branch_id::text AS branch_id,
              working_hours, weekly_holiday, qr_check_in_enabled, seat_auto_release_days, updated_at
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
