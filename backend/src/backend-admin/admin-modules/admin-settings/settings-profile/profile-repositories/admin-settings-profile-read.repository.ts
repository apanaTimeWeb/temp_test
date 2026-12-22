// RESPONSIBILITY: Read repository for TENANT_DB admin_profile_settings and user session/login history (Rule 7, 39A, 75).
// FLOW: AdminSettingsProfileService -> AdminSettingsProfileReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  ADMIN_SETTINGS_PROFILE_MAX_HISTORY,
  ADMIN_SETTINGS_PROFILE_MAX_SESSIONS,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-constants/admin-settings-profile.constants.js';
import {
  AdminSettingsProfileMapper,
  type AdminProfileLoginHistoryDbRow,
  type AdminProfileSessionDbRow,
  type AdminSettingsProfileDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminSettingsProfileDomain,
  AdminSettingsProfileLoginHistoryDomain,
  AdminSettingsProfileSessionDomain,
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
  constructor(private readonly mapper: AdminSettingsProfileMapper) {}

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
   * [Scope: TENANT_DB] Locks and fetches active profile settings inside a write transaction.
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

  /**
   * [Scope: MASTER_DB] Reads fallback library metadata when admin_profile_settings is not yet initialized.
   */
  async findLibraryFallback(
    manager: EntityManager,
    libraryId: string,
  ): Promise<AdminSettingsProfileLibraryFallbackRow | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, name, contact_email, contact_phone
       FROM public.libraries
       WHERE id = $1::uuid AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId],
    )) as AdminSettingsProfileLibraryFallbackRow[];
    return rows[0] ?? null;
  }

  /**
   * [Scope: MASTER_DB] Locks and fetches authenticated user credentials for password change.
   */
  async findUserForPasswordChange(
    manager: EntityManager,
    userId: string,
  ): Promise<AdminSettingsProfileUserCredentialRow | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, email, password_hash
       FROM public.users
       WHERE id = $1::uuid AND deleted_at IS NULL
       FOR UPDATE`,
      [userId],
    )) as AdminSettingsProfileUserCredentialRow[];
    return rows[0] ?? null;
  }

  /**
   * [Scope: MASTER_DB] Lists active device sessions for the authenticated admin user with deterministic ordering.
   */
  async listUserSessions(
    manager: EntityManager,
    userId: string,
    currentSessionId?: string,
  ): Promise<AdminSettingsProfileSessionDomain[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, device, browser, location, ip_address::text AS ip_address, last_seen_at, started_at
       FROM public.user_sessions
       WHERE user_id = $1::uuid
         AND deleted_at IS NULL
         AND revoked_at IS NULL
         AND LOWER(status) = 'active'
         AND (expires_at IS NULL OR expires_at > NOW())
       ORDER BY last_seen_at DESC, id DESC
       LIMIT $2`,
      [userId, ADMIN_SETTINGS_PROFILE_MAX_SESSIONS],
    )) as AdminProfileSessionDbRow[];
    return rows.map((r) => this.mapper.toSessionDomain(r, currentSessionId));
  }

  /**
   * [Scope: MASTER_DB] Lists recent authentication attempts for the authenticated admin user with deterministic ordering.
   */
  async listUserLoginHistory(manager: EntityManager, userId: string): Promise<AdminSettingsProfileLoginHistoryDomain[]> {
    const rows = (await manager.query(
      `SELECT id::text AS id, occurred_at, ip_address::text AS ip_address, device, browser, status, failure_reason
       FROM public.user_login_attempts
       WHERE user_id = $1::uuid
       ORDER BY occurred_at DESC, id DESC
       LIMIT $2`,
      [userId, ADMIN_SETTINGS_PROFILE_MAX_HISTORY],
    )) as AdminProfileLoginHistoryDbRow[];
    return rows.map((r) => this.mapper.toLoginHistoryDomain(r));
  }
}
