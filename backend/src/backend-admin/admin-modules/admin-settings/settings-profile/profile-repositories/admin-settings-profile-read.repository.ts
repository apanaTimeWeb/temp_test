// RESPONSIBILITY: Read repository for TENANT_DB admin_profile_settings (Rule 7, 39A).
// FLOW: AdminSettingsProfileService -> AdminSettingsProfileReadRepository -> PostgreSQL (admin_profile_settings)

import { Injectable } from '@nestjs/common';

import {
  AdminSettingsProfileMapper,
  type AdminSettingsProfileDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminSettingsProfileDomain } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-domain/admin-settings-profile.domain.js';

@Injectable()
export class AdminSettingsProfileReadRepository {
  constructor(private readonly mapper: AdminSettingsProfileMapper) {}

  /**
   * [Scope: TENANT_DB] Fetches active profile settings for the given gym/tenant.
   */
  async findByLibraryId(manager: EntityManager, libraryId: string): Promise<AdminSettingsProfileDomain | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, library_id::text AS library_id, library_name, initials, contact_email, contact_phone,
              business_timezone, currency_code, logo_url, bio,
              license_key, saas_subscription_status, saas_plan_id::text AS saas_plan_id,
              saas_subscription_id::text AS saas_subscription_id,
              platform_config_default_id::text AS platform_config_default_id, updated_at
       FROM public.admin_profile_settings
       WHERE library_id = $1::uuid AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId],
    )) as AdminSettingsProfileDbRow[];

    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }
}
