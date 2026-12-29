// RESPONSIBILITY: Dedicated MASTER_DB read repository for libraries fallback, user credentials, sessions, and login history (Rule 39A, 39B, 75).
// FLOW: AdminSettingsProfileService / AdminSettingsProfileReadRepository -> AdminSettingsProfileMasterReadRepository -> MASTER_DB PostgreSQL

import { Injectable } from '@nestjs/common';

import { AdminSettingsProfileConflictException } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-exceptions/admin-settings-profile.exceptions.js';
import {
  ADMIN_SETTINGS_PROFILE_MAX_HISTORY,
  ADMIN_SETTINGS_PROFILE_MAX_SESSIONS,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-constants/admin-settings-profile.constants.js';
import {
  AdminSettingsProfileMapper,
  type AdminProfileLoginHistoryDbRow,
  type AdminProfileSessionDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminSettingsProfileLoginHistoryDomain,
  AdminSettingsProfileSessionDomain,
  AdminSettingsProfileSignedInAccountDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-domain/admin-settings-profile.domain.js';
import type {
  AdminSettingsProfileLibraryFallbackRow,
  AdminSettingsProfileSignedInAccountRow,
  AdminSettingsProfileUserCredentialRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-types/admin-settings-profile.types.js';

function assertSeparateMasterReadManager(manager: EntityManager): void {
  if (manager.queryRunner?.isTransactionActive === true) {
    throw new AdminSettingsProfileConflictException('SPLIT_DB.CROSS_TRANSACTION_READ_FORBIDDEN');
  }
}

@Injectable()
export class AdminSettingsProfileMasterReadRepository {
  constructor(private readonly mapper: AdminSettingsProfileMapper) {}

  /**
   * [Scope: MASTER_DB] Reads fallback library metadata in a standalone call (outside any TENANT_DB transaction).
   */
  async findLibraryFallback(
    manager: EntityManager,
    libraryId: string,
  ): Promise<AdminSettingsProfileLibraryFallbackRow | null> {
    assertSeparateMasterReadManager(manager);
    const rows = (await manager.query(
      `SELECT id::text AS id, name, contact_email, contact_phone, timezone
       FROM public.libraries
       WHERE id = $1::uuid AND deleted_at IS NULL
       LIMIT 1`,
      [libraryId],
    )) as AdminSettingsProfileLibraryFallbackRow[];
    return rows[0] ?? null;
  }

  /**
   * [Scope: MASTER_DB] Locks and fetches authenticated user credentials inside a MASTER_DB-only password change transaction.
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
   * [Scope: MASTER_DB] Lists active device sessions in a standalone MASTER_DB read call with deterministic ordering.
   */
  async listUserSessions(
    manager: EntityManager,
    userId: string,
    currentSessionId?: string,
  ): Promise<AdminSettingsProfileSessionDomain[]> {
    assertSeparateMasterReadManager(manager);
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
   * [Scope: MASTER_DB] Reads signed-in user identity metadata (separate from tenant library details).
   */
  async findSignedInAccount(
    manager: EntityManager,
    userId: string,
    actorRole?: string | null,
  ): Promise<AdminSettingsProfileSignedInAccountDomain | null> {
    assertSeparateMasterReadManager(manager);
    const rows = (await manager.query(
      `SELECT id::text AS id, display_name, email, username
       FROM public.users
       WHERE id = $1::uuid AND deleted_at IS NULL
       LIMIT 1`,
      [userId],
    )) as AdminSettingsProfileSignedInAccountRow[];
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      displayName: row.display_name ?? null,
      email: row.email ?? null,
      username: row.username ?? null,
      role: actorRole?.trim() || null,
    };
  }

  /**
   * [Scope: MASTER_DB] Lists recent authentication attempts in a standalone MASTER_DB read call with deterministic ordering.
   */
  async listUserLoginHistory(manager: EntityManager, userId: string): Promise<AdminSettingsProfileLoginHistoryDomain[]> {
    assertSeparateMasterReadManager(manager);
    const rows = (await manager.query(
      `SELECT id::text AS id, occurred_at, ip_address::text AS ip_address, device, browser, location, status, failure_reason
       FROM public.user_login_attempts
       WHERE user_id = $1::uuid
       ORDER BY occurred_at DESC, id DESC
       LIMIT $2`,
      [userId, ADMIN_SETTINGS_PROFILE_MAX_HISTORY],
    )) as AdminProfileLoginHistoryDbRow[];
    return rows.map((r) => this.mapper.toLoginHistoryDomain(r));
  }
}
