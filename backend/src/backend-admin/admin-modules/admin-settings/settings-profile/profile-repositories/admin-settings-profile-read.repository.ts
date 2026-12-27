// RESPONSIBILITY: TENANT_DB read repository for admin_profile_settings; delegates MASTER_DB reads to AdminSettingsProfileMasterReadRepository (Rule 7, 39A, 39B, 75).
// FLOW: AdminSettingsProfileService -> AdminSettingsProfileReadRepository (TENANT_DB) | AdminSettingsProfileMasterReadRepository (MASTER_DB)

import { Injectable, Optional } from '@nestjs/common';

import {
  AdminSettingsProfileMapper,
  type AdminSettingsProfileDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile.mapper.js';
import { AdminSettingsProfileMasterReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-master-read.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminSettingsProfileDomain,
  AdminSettingsProfileLoginHistoryDomain,
  AdminSettingsProfileSessionDomain,
  AdminSettingsProfileSignedInAccountDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-domain/admin-settings-profile.domain.js';
import type {
  AdminSettingsProfileLibraryFallbackRow,
  AdminSettingsProfileUserCredentialRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-types/admin-settings-profile.types.js';

const PROFILE_SELECT_COLUMNS = `
  id::text AS id, library_id::text AS library_id, library_name, initials, contact_email, contact_phone,
  business_timezone, currency_code, logo_url, bio,
  license_key, saas_subscription_status, saas_plan_id::text AS saas_plan_id,
  saas_subscription_id::text AS saas_subscription_id,
  platform_config_default_id::text AS platform_config_default_id, updated_at`;

@Injectable()
export class AdminSettingsProfileReadRepository {
  private readonly masterReadRepo: AdminSettingsProfileMasterReadRepository;

  constructor(
    private readonly mapper: AdminSettingsProfileMapper,
    @Optional() masterReadRepo?: AdminSettingsProfileMasterReadRepository,
  ) {
    this.masterReadRepo = masterReadRepo ?? new AdminSettingsProfileMasterReadRepository(mapper);
  }

  /**
   * [Scope: TENANT_DB] Fetches active profile settings for the given library tenant.
   */
  async findByLibraryId(manager: EntityManager, libraryId: string): Promise<AdminSettingsProfileDomain | null> {
    const rows = (await manager.query(
      `SELECT ${PROFILE_SELECT_COLUMNS}
       FROM public.admin_profile_settings
       WHERE library_id = $1::uuid AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId],
    )) as AdminSettingsProfileDbRow[];

    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /**
   * [Scope: TENANT_DB] Locks and fetches active profile settings inside a TENANT_DB write transaction.
   */
  async findForUpdate(manager: EntityManager, libraryId: string): Promise<AdminSettingsProfileDomain | null> {
    const rows = (await manager.query(
      `SELECT ${PROFILE_SELECT_COLUMNS}
       FROM public.admin_profile_settings
       WHERE library_id = $1::uuid AND deleted_at IS NULL
       FOR UPDATE`,
      [libraryId],
    )) as AdminSettingsProfileDbRow[];

    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /** [Scope: MASTER_DB] Delegates standalone library fallback lookup to MasterReadRepository. */
  findLibraryFallback(
    manager: EntityManager,
    libraryId: string,
  ): Promise<AdminSettingsProfileLibraryFallbackRow | null> {
    return this.masterReadRepo.findLibraryFallback(manager, libraryId);
  }

  /** [Scope: MASTER_DB] Delegates credential lock lookup to MasterReadRepository. */
  findUserForPasswordChange(
    manager: EntityManager,
    userId: string,
  ): Promise<AdminSettingsProfileUserCredentialRow | null> {
    return this.masterReadRepo.findUserForPasswordChange(manager, userId);
  }

  /** [Scope: MASTER_DB] Delegates standalone active session listing to MasterReadRepository. */
  listUserSessions(
    manager: EntityManager,
    userId: string,
    currentSessionId?: string,
  ): Promise<AdminSettingsProfileSessionDomain[]> {
    return this.masterReadRepo.listUserSessions(manager, userId, currentSessionId);
  }

  /** [Scope: MASTER_DB] Delegates standalone login history listing to MasterReadRepository. */
  listUserLoginHistory(manager: EntityManager, userId: string): Promise<AdminSettingsProfileLoginHistoryDomain[]> {
    return this.masterReadRepo.listUserLoginHistory(manager, userId);
  }

  /** [Scope: MASTER_DB] Delegates standalone signed-in account lookup to MasterReadRepository. */
  findSignedInAccount(
    manager: EntityManager,
    userId: string,
    actorRole?: string | null,
  ): Promise<AdminSettingsProfileSignedInAccountDomain | null> {
    return this.masterReadRepo.findSignedInAccount(manager, userId, actorRole);
  }
}
