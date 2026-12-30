// RESPONSIBILITY: Write repository for TENANT_DB admin_profile_settings, user credentials/sessions, audit_logs, and outbox_events (Rule 7, 99).
// FLOW: AdminSettingsProfileService -> AdminSettingsProfileWriteRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Inject, Injectable, Optional } from '@nestjs/common';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';
import { recordCorePasswordHistory } from '@/core/security/core-password-policy.helper.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { ADMIN_SETTINGS_PROFILE_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-constants/admin-settings-profile.constants.js';
import { deriveProfileInitials } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-domain/admin-settings-profile-password.helper.js';
import {
  AdminSettingsProfileConflictException,
  AdminSettingsProfileTransactionFailedException,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-exceptions/admin-settings-profile.exceptions.js';
import {
  AdminSettingsProfileMapper,
  type AdminSettingsProfileDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminSettingsProfileDomain } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-domain/admin-settings-profile.domain.js';
import type {
  AdminSettingsProfileAuditInput,
  AdminSettingsProfileOutboxInput,
  UpsertProfileSettingInput,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-types/admin-settings-profile.types.js';

@Injectable()
export class AdminSettingsProfileWriteRepository {
  constructor(
    private readonly mapper: AdminSettingsProfileMapper,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  /**
   * [Scope: TENANT_DB] Upserts tenant profile settings matching UQ_adm_prof_set_library_id and syncs public.libraries metadata.
   */
  async upsertProfile(manager: EntityManager, input: UpsertProfileSettingInput): Promise<AdminSettingsProfileDomain> {
    const existingCurrencyRows = (await manager.query(
      `SELECT currency_code FROM public.admin_profile_settings WHERE library_id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [input.libraryId],
    )) as Array<{ currency_code?: string | null }>;
    const previousCurrency = existingCurrencyRows[0]?.currency_code?.trim().toUpperCase();
    const nextCurrency = input.currencyCode.trim().toUpperCase();
    if (previousCurrency && previousCurrency !== nextCurrency) {
      // SEC-06: Refuse currency mutation once any non-deleted financial records exist for this library.
      const financialRows = (await manager.query(
        `SELECT (
           EXISTS (SELECT 1 FROM public.admin_payments WHERE library_id = $1::uuid AND deleted_at IS NULL) OR
           EXISTS (SELECT 1 FROM public.admin_expenses WHERE library_id = $1::uuid AND deleted_at IS NULL) OR
           EXISTS (SELECT 1 FROM public.admin_security_deposits WHERE library_id = $1::uuid AND deleted_at IS NULL) OR
           EXISTS (SELECT 1 FROM public.admin_staff_payrolls WHERE library_id = $1::uuid AND deleted_at IS NULL)
         ) AS has_records`,
        [input.libraryId],
      )) as Array<{ has_records?: boolean }>;
      if (financialRows[0]?.has_records) {
        throw new AdminSettingsProfileConflictException(
          'Cannot change currency code after payments, expenses, security deposits, or payroll records exist.',
        );
      }
    }

    const computedInitials = input.initials ?? deriveProfileInitials(input.libraryName);

    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_profile_settings
        (id, library_id, library_name, initials, contact_email, contact_phone, business_timezone, currency_code, logo_url, bio, revision)
       VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8, $9, $10, 0)
       ON CONFLICT (library_id) WHERE deleted_at IS NULL
       DO UPDATE SET
         deleted_at = NULL,
         library_name = EXCLUDED.library_name,
         initials = COALESCE(EXCLUDED.initials, admin_profile_settings.initials),
         contact_email = EXCLUDED.contact_email,
         contact_phone = EXCLUDED.contact_phone,
         business_timezone = EXCLUDED.business_timezone,
         currency_code = EXCLUDED.currency_code,
         logo_url = CASE WHEN $11::boolean THEN EXCLUDED.logo_url ELSE admin_profile_settings.logo_url END,
         bio = CASE WHEN $12::boolean THEN EXCLUDED.bio ELSE admin_profile_settings.bio END,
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
        input.logoUrl !== undefined,
        input.bio !== undefined,
      ],
    )) as AdminSettingsProfileDbRow[];

    if (!rows[0]) {
      throw new AdminSettingsProfileTransactionFailedException();
    }
    await manager.query(
      `UPDATE public.libraries
          SET name = $2,
              contact_email = $3,
              contact_phone = $4,
              timezone = $5,
              updated_at = CURRENT_TIMESTAMP
        WHERE id = $1::uuid AND deleted_at IS NULL`,
      [input.libraryId, input.libraryName, input.contactEmail, input.contactPhone, input.businessTimezone],
    );
    return this.mapper.toDomain(rows[0]);
  }

  /**
   * [Scope: MASTER_DB] Updates authenticated user's personal display_name strictly scoped to actorId.
   */
  async updateUserDisplayName(
    manager: EntityManager,
    userId: string,
    displayName: string,
  ): Promise<{ id: string; display_name: string | null; email: string | null; username: string | null }> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.users
          SET display_name = $1,
              revision = revision + 1,
              updated_at = CURRENT_TIMESTAMP
        WHERE id = $2::uuid AND deleted_at IS NULL
        RETURNING id::text AS id, display_name, email, username`,
      [displayName, userId],
    )) as Array<{ id: string; display_name: string | null; email: string | null; username: string | null }>;
    if (!rows[0]) {
      throw new AdminSettingsProfileTransactionFailedException();
    }
    return rows[0];
  }

  /**
   * [Scope: MASTER_DB] Updates user password hash, clears temp flag, checks 0-row, and revokes other active sessions.
   */
  async updateUserPassword(
    manager: EntityManager,
    userId: string,
    passwordHash: string,
    exceptSessionId?: string,
    previousPasswordHash?: string | null,
    keepHistoryCount = 10,
  ): Promise<void> {
    const updated = extractReturningRows(await manager.query(
      `UPDATE public.users
       SET password_hash = $1,
           is_temporary_password = false,
           password_changed_at = clock_timestamp(),
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2::uuid AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [passwordHash, userId],
    )) as Array<{ id: string }>;
    if (updated.length === 0) {
      throw new AdminSettingsProfileTransactionFailedException();
    }
    if (previousPasswordHash) {
      await recordCorePasswordHistory(manager, userId, previousPasswordHash, keepHistoryCount);
    }
    const revokeParams: unknown[] = [userId];
    // Revoke ALL active sessions (including current) on password change for security (Item 7).
    void exceptSessionId;
    await manager.query(
      `UPDATE public.user_sessions
          SET status = 'REVOKED', revoked_at = NOW(), updated_at = NOW(), revision = revision + 1
        WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL
          AND LOWER(status) = 'active' AND (expires_at IS NULL OR expires_at > NOW())`,
      revokeParams,
    );
  }

  /** Post-commit targeted auth cache invalidation for a user after password change. */
  async invalidateUserAuthCache(userId: string): Promise<void> {
    await this.authContext?.invalidateUser(userId);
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

  /**
   * Writes an audit log record in public.audit_logs within the active transaction.
   */
  async writeAuditLog(manager: EntityManager, input: AdminSettingsProfileAuditInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs (
         id, library_id, actor_id, actor_role, operation, occurred_at, outcome,
         resource_type, resource_id, request_id, old_value, new_value
       ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', $6, $7, $8::uuid, $9::jsonb, $10::jsonb)`,
      [
        randomUUID(),
        input.libraryId,
        input.actorId,
        input.actorRole,
        input.operation,
        input.resourceType,
        input.resourceId,
        input.requestId,
        input.oldValue ? JSON.stringify(input.oldValue) : null,
        JSON.stringify(input.newValue),
      ],
    );
  }

  /**
   * Writes a Rule 50 transactional outbox event in public.outbox_events within the active transaction.
   */
  async writeOutboxEvent(manager: EntityManager, input: AdminSettingsProfileOutboxInput): Promise<void> {
    const eventId = randomUUID();
    await manager.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
       ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
      [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_SETTINGS_PROFILE_EVENT_SCHEMA_VERSION],
    );
  }
}
