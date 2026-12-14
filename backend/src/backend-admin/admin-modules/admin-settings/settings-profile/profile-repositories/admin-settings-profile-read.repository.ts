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

  /**
   * [Scope: MASTER_DB] Reads fallback library metadata when admin_profile_settings is not yet initialized.
   */
  async findLibraryFallback(
    manager: EntityManager,
    libraryId: string,
  ): Promise<{ id: string; name?: string | null; contact_email?: string | null; contact_phone?: string | null } | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, name, contact_email, contact_phone
       FROM public.superadmin_libraries
       WHERE id = $1::uuid AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId],
    ).catch(() => [])) as Array<{ id: string; name?: string | null; contact_email?: string | null; contact_phone?: string | null }>;
    return rows[0] ?? null;
  }

  /**
   * [Scope: MASTER_DB] Locks and fetches authenticated user credentials for password change.
   */
  async findUserForPasswordChange(
    manager: EntityManager,
    userId: string,
  ): Promise<{ id: string; email: string; password_hash: string | null } | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, email, password_hash
       FROM public.users
       WHERE id = $1::uuid AND deleted_at IS NULL
       FOR UPDATE`,
      [userId],
    )) as Array<{ id: string; email: string; password_hash: string | null }>;
    return rows[0] ?? null;
  }
}
