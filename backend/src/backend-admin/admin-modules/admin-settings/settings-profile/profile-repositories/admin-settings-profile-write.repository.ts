// RESPONSIBILITY: Write repository for TENANT_DB admin_profile_settings (Rule 7, 99).
// FLOW: AdminSettingsProfileService -> AdminSettingsProfileWriteRepository -> PostgreSQL (admin_profile_settings)

import { randomUUID } from 'node:crypto';

import { Inject, Injectable, InternalServerErrorException, Optional } from '@nestjs/common';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminSettingsProfileMapper,
  type AdminSettingsProfileDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminSettingsProfileDomain } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-domain/admin-settings-profile.domain.js';
import type { UpsertProfileSettingInput } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-types/admin-settings-profile.types.js';

@Injectable()
export class AdminSettingsProfileWriteRepository {
  constructor(
    private readonly mapper: AdminSettingsProfileMapper,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  /**
   * [Scope: TENANT_DB] Upserts tenant profile settings atomically.
   */
  async upsertProfile(manager: EntityManager, input: UpsertProfileSettingInput): Promise<AdminSettingsProfileDomain> {
    const computedInitials =
      input.initials ??
      (input.libraryName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0]?.toUpperCase() ?? '')
        .join('') ||
        null);

    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_profile_settings
        (id, library_id, library_name, initials, contact_email, contact_phone, business_timezone, currency_code, logo_url, bio, revision)
       VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8, $9, $10, 0)
       ON CONFLICT (library_id) WHERE deleted_at IS NULL
       DO UPDATE SET
         library_name = EXCLUDED.library_name,
         initials = COALESCE(EXCLUDED.initials, admin_profile_settings.initials),
         contact_email = EXCLUDED.contact_email,
         contact_phone = EXCLUDED.contact_phone,
         business_timezone = EXCLUDED.business_timezone,
         currency_code = EXCLUDED.currency_code,
         logo_url = COALESCE(EXCLUDED.logo_url, admin_profile_settings.logo_url),
         bio = COALESCE(EXCLUDED.bio, admin_profile_settings.bio),
         revision = admin_profile_settings.revision + 1,
         updated_at = CURRENT_TIMESTAMP
       RETURNING id::text AS id, library_id::text AS library_id, library_name, initials, contact_email, contact_phone,
                 business_timezone, currency_code, logo_url, bio,
                 license_key, saas_subscription_status, saas_plan_id::text AS saas_plan_id,
                 saas_subscription_id::text AS saas_subscription_id,
                 platform_config_default_id::text AS platform_config_default_id, updated_at`,
      [
        randomUUID(),
        input.libraryId,
        input.libraryName,
        computedInitials,
        input.contactEmail,
        input.contactPhone,
        input.businessTimezone,
        input.currencyCode,
        input.logoUrl ?? null,
        input.bio ?? null,
      ],
    )) as AdminSettingsProfileDbRow[];

    if (!rows[0]) {
      throw new InternalServerErrorException('PROFILE_UPSERT_EMPTY_RESULT');
    }
    return this.mapper.toDomain(rows[0]);
  }

  /**
   * [Scope: MASTER_DB] Updates user password hash and clears temporary password flag.
   */
  async updateUserPassword(manager: EntityManager, userId: string, email: string, passwordHash: string): Promise<void> {
    await manager.query(
      `UPDATE public.users
       SET password_hash = $1,
           is_temporary_password = false,
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2::uuid`,
      [passwordHash, userId],
    );

    try {
      await manager.query(
        `UPDATE public.superadmin_users_directory_records
         SET is_temporary_password = false,
             updated_at = NOW()
         WHERE lower(email) = lower($1) AND deleted_at IS NULL`,
        [email],
      );
    } catch {
      // Directory table may not exist in isolated admin-only test environments
    }
  }

  /**
   * [Scope: MASTER_DB] Revokes an active session owned by the authenticated user.
   */
  async revokeUserSession(manager: EntityManager, userId: string, sessionId: string): Promise<{ id: string } | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.user_sessions
       SET status = 'REVOKED',
           revoked_at = NOW(),
           updated_at = NOW(),
           revision = revision + 1
       WHERE id = $2::uuid
         AND user_id = $1::uuid
         AND deleted_at IS NULL
         AND revoked_at IS NULL
       RETURNING id::text AS id`,
      [userId, sessionId],
    )) as Array<{ id: string }>;
    if (rows[0]) {
      await this.authContext?.invalidateSession(userId, sessionId);
    }
    return rows[0] ?? null;
  }
}
