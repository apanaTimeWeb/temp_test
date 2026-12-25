// RESPONSIBILITY: Write repository for security policies, user lock status, audit logs, and outbox events (Rule 7, 75, 99).
// FLOW: AdminSettingsSecurityService -> AdminSettingsSecurityWriteRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Inject, Injectable, Optional } from '@nestjs/common';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { ADMIN_SETTINGS_SECURITY_EVENT_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-constants/admin-settings-security.constants.js';
import { AdminSettingsSecurityTransactionFailedException } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-exceptions/admin-settings-security.exceptions.js';
import { AdminSettingsSecurityMapper } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminSettingsSecurityManagedUserDomain,
  AdminSettingsSecurityPolicyDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-domain/admin-settings-security.domain.js';
import type {
  AdminSecurityManagedUserDbRow,
  AdminSecurityPolicyDbRow,
  AdminSettingsSecurityAuditInput,
  AdminSettingsSecurityOutboxInput,
  UpdateUserLockStatusInput,
  UpsertSecurityPolicyInput,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-types/admin-settings-security.types.js';

@Injectable()
export class AdminSettingsSecurityWriteRepository {
  constructor(
    private readonly mapper: AdminSettingsSecurityMapper,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  /** [Scope: TENANT_DB] Upserts tenant security policy matching UQ_adm_sec_pol_library_id. */
  async upsertPolicy(manager: EntityManager, input: UpsertSecurityPolicyInput): Promise<AdminSettingsSecurityPolicyDomain> {
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_security_policies
        (id, library_id, mfa_required, session_timeout_minutes, max_failed_attempts, ip_allowlist, revision)
       VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6::jsonb, 0)
       ON CONFLICT (library_id) WHERE deleted_at IS NULL
       DO UPDATE SET
         deleted_at = NULL,
         mfa_required = EXCLUDED.mfa_required,
         session_timeout_minutes = EXCLUDED.session_timeout_minutes,
         max_failed_attempts = EXCLUDED.max_failed_attempts,
         ip_allowlist = EXCLUDED.ip_allowlist,
         revision = admin_security_policies.revision + 1,
         updated_at = CURRENT_TIMESTAMP
       RETURNING id::text AS id, library_id::text AS library_id, mfa_required, session_timeout_minutes,
                 max_failed_attempts, ip_allowlist, updated_at`,
      [
        randomUUID(), input.libraryId, input.mfaRequired, input.sessionTimeoutMinutes,
        input.maxFailedAttempts, JSON.stringify(input.ipAllowlist),
      ],
    )) as AdminSecurityPolicyDbRow[];

    if (!rows[0]) throw new AdminSettingsSecurityTransactionFailedException();
    return this.mapper.toPolicyDomain(rows[0]);
  }

  /** [Scope: MASTER_DB] Locks or unlocks a tenant-only non-protected user account with explicit text casts (prevents PG 42P08 & cross-tenant DoS). */
  async updateUserLockStatus(
    manager: EntityManager,
    input: UpdateUserLockStatusInput,
    actorRole = 'ADMIN',
  ): Promise<AdminSettingsSecurityManagedUserDomain | null> {
    const canTouchAdmin = actorRole.trim().toUpperCase() === 'LIBRARY_OWNER' || actorRole.trim().toUpperCase() === 'SUPERADMIN';
    const protectedRoles = canTouchAdmin
      ? `('superadmin', 'platform_admin', 'platform_superadmin', 'library_owner')`
      : `('superadmin', 'platform_admin', 'platform_superadmin', 'library_owner', 'admin')`;
    const cleanReason = input.reason?.trim() || (input.status === 'LOCKED' ? 'Locked by administrator' : null);
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.users u
       SET status = $3::text,
           locked_at = CASE WHEN $3::text = 'LOCKED' THEN NOW() ELSE NULL END,
           lock_reason = CASE WHEN $3::text = 'LOCKED' THEN $4::text ELSE NULL END,
           updated_at = NOW(),
           revision = u.revision + 1
       WHERE u.id = $2::uuid
         AND u.deleted_at IS NULL
         AND EXISTS (
           SELECT 1 FROM public.role_user_assignments rua
           WHERE rua.user_id = u.id AND rua.library_id = $1::uuid AND rua.deleted_at IS NULL
             AND (rua.expires_at IS NULL OR rua.expires_at > NOW())
         )
         AND NOT EXISTS (
           SELECT 1 FROM public.role_user_assignments rua_fx
           INNER JOIN public.roles r_fx ON r_fx.id = rua_fx.role_id AND r_fx.deleted_at IS NULL
           WHERE rua_fx.user_id = u.id AND rua_fx.deleted_at IS NULL
             AND (rua_fx.expires_at IS NULL OR rua_fx.expires_at > NOW())
             AND (rua_fx.library_id IS DISTINCT FROM $1::uuid OR LOWER(r_fx.name) IN ${protectedRoles})
         )
       RETURNING u.id::text AS id, u.display_name, u.email, u.status, u.locked_at, u.lock_reason,
                 COALESCE(
                   (SELECT r.name
                    FROM public.role_user_assignments rua2
                    INNER JOIN public.roles r ON r.id = rua2.role_id AND r.deleted_at IS NULL
                    WHERE rua2.user_id = u.id AND rua2.library_id = $1::uuid AND rua2.deleted_at IS NULL
                      AND (rua2.expires_at IS NULL OR rua2.expires_at > NOW())
                    ORDER BY rua2.created_at DESC, rua2.id DESC
                    LIMIT 1),
                   'Staff'
                 ) AS user_role`,
      [input.libraryId, input.targetUserId, input.status, cleanReason],
    )) as AdminSecurityManagedUserDbRow[];

    if (!rows[0]) return null;

    if (input.status === 'LOCKED') {
      await manager.query(
        `UPDATE public.user_sessions
         SET status = 'REVOKED', revoked_at = NOW(), updated_at = NOW(), revision = revision + 1
         WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL
           AND LOWER(status) = 'active' AND (expires_at IS NULL OR expires_at > NOW())`,
        [input.targetUserId],
      );
    }

    return this.mapper.toManagedUserDomain(rows[0]);
  }

  /** Post-commit auth cache invalidation for a locked/unlocked user. */
  async invalidateUserCache(userId: string): Promise<void> {
    await this.authContext?.invalidateUser(userId);
  }

  /** Writes an audit log record in public.audit_logs within the active transaction. */
  async writeAuditLog(manager: EntityManager, input: AdminSettingsSecurityAuditInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs
        (id, library_id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, old_value, new_value)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', $6, $7, $8::uuid, $9, $10::jsonb, $11::jsonb)`,
      [
        randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation,
        input.resourceType, input.resourceId, input.requestId, input.reason ?? null,
        input.oldValue ? JSON.stringify(input.oldValue) : null,
        input.newValue ? JSON.stringify(input.newValue) : null,
      ],
    );
  }

  /** Writes a Rule 50 transactional outbox event in public.outbox_events within the active transaction. */
  async writeOutboxEvent(manager: EntityManager, input: AdminSettingsSecurityOutboxInput): Promise<void> {
    const eventId = randomUUID();
    await manager.query(
      `INSERT INTO public.outbox_events
        (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
       VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
      [randomUUID(), eventId, input.eventType, input.aggregateId, JSON.stringify({ ...input.payload, eventId }), ADMIN_SETTINGS_SECURITY_EVENT_SCHEMA_VERSION],
    );
  }
}
