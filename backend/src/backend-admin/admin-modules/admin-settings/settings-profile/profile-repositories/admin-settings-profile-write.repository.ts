// RESPONSIBILITY: Write repository for TENANT_DB admin_profile_settings (Rule 7, 99).
// FLOW: Service -> AdminSettingsProfileWriteRepository -> TENANT_DB
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';
import type { AdminSettingsProfileDomain } from '../profile-domain/admin-settings-profile.domain.ts';
import {
  AdminSettingsProfileMapper,
  type AdminSettingsProfileDbRow,
} from '../profile-mappers/admin-settings-profile.mapper.ts';
import type { UpsertProfileSettingInput } from '../profile-types/admin-settings-profile.types.ts';

@Injectable()
export class AdminSettingsProfileWriteRepository {
  constructor(private readonly mapper: AdminSettingsProfileMapper) {}

  /**
   * [Scope: TENANT_DB] Upserts tenant profile settings atomically.
   */
  async upsertProfile(manager: EntityManager, input: UpsertProfileSettingInput): Promise<AdminSettingsProfileDomain> {
    const initials = input.ownerName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? '')
      .join('');

    const rows = (await manager.query(
      `INSERT INTO public.admin_profile_settings
        (id, gym_id, library_name, owner_name, initials, email, phone, address, bio, revision)
       VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8, $9, 0)
       ON CONFLICT (gym_id) WHERE deleted_at IS NULL
       DO UPDATE SET
         library_name = EXCLUDED.library_name,
         owner_name = EXCLUDED.owner_name,
         initials = EXCLUDED.initials,
         email = EXCLUDED.email,
         phone = EXCLUDED.phone,
         address = COALESCE(EXCLUDED.address, admin_profile_settings.address),
         bio = COALESCE(EXCLUDED.bio, admin_profile_settings.bio),
         revision = admin_profile_settings.revision + 1,
         updated_at = CURRENT_TIMESTAMP
       RETURNING id::text AS id, gym_id::text AS gym_id, library_name, owner_name, initials, email, phone, address, bio,
                 license_key, saas_subscription_status, saas_plan_id::text AS saas_plan_id,
                 saas_subscription_id::text AS saas_subscription_id,
                 platform_config_default_id::text AS platform_config_default_id, updated_at`,
      [
        randomUUID(),
        input.gymId,
        input.libraryName,
        input.ownerName,
        initials || null,
        input.email,
        input.phone,
        input.address ?? null,
        input.bio ?? null,
      ],
    )) as AdminSettingsProfileDbRow[];

    if (!rows[0]) {
      throw new Error('PROFILE_UPSERT_EMPTY_RESULT');
    }
    return this.mapper.toDomain(rows[0]);
  }
}
