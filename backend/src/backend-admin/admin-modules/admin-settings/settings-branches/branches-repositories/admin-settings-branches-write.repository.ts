// RESPONSIBILITY: Write repository for TENANT_DB admin_branch_settings (Rule 7, 99).
// FLOW: AdminSettingsBranchesService -> AdminSettingsBranchesWriteRepository -> PostgreSQL (admin_branch_settings)

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminSettingsBranchesMapper,
  type AdminSettingsBranchDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-mappers/admin-settings-branches.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminSettingsBranchDomain } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-domain/admin-settings-branches.domain.js';
import type { UpsertBranchSettingInput } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-types/admin-settings-branches.types.js';

@Injectable()
export class AdminSettingsBranchesWriteRepository {
  constructor(private readonly mapper: AdminSettingsBranchesMapper) {}

  /**
   * [Scope: TENANT_DB] Upserts branch operational settings.
   */
  async upsertBranchSetting(manager: EntityManager, input: UpsertBranchSettingInput): Promise<AdminSettingsBranchDomain> {
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_branch_settings
        (id, library_id, branch_id, manager_name, timing_label, total_capacity, status, support_phone, support_email, address_override)
        VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, COALESCE($6, 0), COALESCE($7::text::public.admin_branch_settings_status_enum, 'ACTIVE'::public.admin_branch_settings_status_enum), $8, $9, $10)
        ON CONFLICT (library_id, branch_id)
        DO UPDATE SET
          deleted_at = NULL,
          manager_name = COALESCE(EXCLUDED.manager_name, admin_branch_settings.manager_name),
          timing_label = COALESCE(EXCLUDED.timing_label, admin_branch_settings.timing_label),
          total_capacity = CASE WHEN $6::integer IS NOT NULL THEN EXCLUDED.total_capacity ELSE admin_branch_settings.total_capacity END,
          status = CASE WHEN $7::text IS NOT NULL THEN EXCLUDED.status ELSE admin_branch_settings.status END,
         support_phone = COALESCE(EXCLUDED.support_phone, admin_branch_settings.support_phone),
         support_email = COALESCE(EXCLUDED.support_email, admin_branch_settings.support_email),
         address_override = COALESCE(EXCLUDED.address_override, admin_branch_settings.address_override),
         revision = admin_branch_settings.revision + 1,
         updated_at = CURRENT_TIMESTAMP
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id,
                 (SELECT b.name FROM public.branches b WHERE b.id = admin_branch_settings.branch_id AND b.library_id = admin_branch_settings.library_id AND b.deleted_at IS NULL LIMIT 1) AS name,
                 (SELECT b.code FROM public.branches b WHERE b.id = admin_branch_settings.branch_id AND b.library_id = admin_branch_settings.library_id AND b.deleted_at IS NULL LIMIT 1) AS code,
                 (SELECT b.city FROM public.branches b WHERE b.id = admin_branch_settings.branch_id AND b.library_id = admin_branch_settings.library_id AND b.deleted_at IS NULL LIMIT 1) AS city,
                 COALESCE(address_override, (SELECT b.address FROM public.branches b WHERE b.id = admin_branch_settings.branch_id AND b.library_id = admin_branch_settings.library_id AND b.deleted_at IS NULL LIMIT 1)) AS address,
                 COALESCE(support_phone, (SELECT b.phone FROM public.branches b WHERE b.id = admin_branch_settings.branch_id AND b.library_id = admin_branch_settings.library_id AND b.deleted_at IS NULL LIMIT 1)) AS phone,
                 COALESCE(support_email, (SELECT b.email FROM public.branches b WHERE b.id = admin_branch_settings.branch_id AND b.library_id = admin_branch_settings.library_id AND b.deleted_at IS NULL LIMIT 1)) AS email,
                 manager_name, timing_label, total_capacity, status, updated_at`,
      [
        randomUUID(),
        input.libraryId,
        input.branchId,
        input.managerName,
        input.timingLabel,
        input.totalCapacity,
        input.status,
        input.phone ?? null,
        input.email ?? null,
        input.address ?? null,
      ],
    )) as AdminSettingsBranchDbRow[];

    if (!rows[0]) {
      throw new InternalServerErrorException('BRANCH_SETTING_UPSERT_EMPTY_RESULT');
    }
    return this.mapper.toDomain(rows[0]);
  }
}
