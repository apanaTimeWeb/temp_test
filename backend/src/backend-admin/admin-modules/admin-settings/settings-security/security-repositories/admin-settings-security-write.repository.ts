// RESPONSIBILITY: Write repository for TENANT_DB admin_security_policies (Rule 7, 99).
// FLOW: AdminSettingsSecurityService -> AdminSettingsSecurityWriteRepository -> PostgreSQL (admin_security_policies)

import { randomUUID } from 'node:crypto';

import { Inject, Injectable, InternalServerErrorException, Optional } from '@nestjs/common';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminSettingsSecurityMapper,
  type AdminSecurityManagedUserDbRow,
  type AdminSecurityPolicyDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminSettingsSecurityManagedUserDomain,
  AdminSettingsSecurityPolicyDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-domain/admin-settings-security.domain.js';

@Injectable()
export class AdminSettingsSecurityWriteRepository {
  constructor(
    private readonly mapper: AdminSettingsSecurityMapper,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  /**
   * [Scope: TENANT_DB] Upserts tenant security policy.
   */
  async upsertPolicy(
    manager: EntityManager,
    input: {
      libraryId: string;
      mfaRequired: boolean;
      sessionTimeoutMinutes: number;
      maxFailedAttempts: number;
      ipAllowlist: string[];
      actorId?: string;
    },
  ): Promise<AdminSettingsSecurityPolicyDomain> {
    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_security_policies
        (id, library_id, mfa_required, session_timeout_minutes, max_failed_attempts, ip_allowlist, revision)
       VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6::jsonb, 0)
       ON CONFLICT (library_id) WHERE deleted_at IS NULL
       DO UPDATE SET
         mfa_required = EXCLUDED.mfa_required,
         session_timeout_minutes = EXCLUDED.session_timeout_minutes,
         max_failed_attempts = EXCLUDED.max_failed_attempts,
         ip_allowlist = EXCLUDED.ip_allowlist,
         revision = admin_security_policies.revision + 1,
         updated_at = CURRENT_TIMESTAMP
       RETURNING id::text AS id, library_id::text AS library_id, mfa_required, session_timeout_minutes,
                 max_failed_attempts, ip_allowlist, updated_at`,
      [
        randomUUID(),
        input.libraryId,
        input.mfaRequired,
        input.sessionTimeoutMinutes,
        input.maxFailedAttempts,
        JSON.stringify(input.ipAllowlist),
      ],
    )) as AdminSecurityPolicyDbRow[];

    if (!rows[0]) {
      throw new InternalServerErrorException('SECURITY_POLICY_UPSERT_EMPTY_RESULT');
    }

    await this.insertAuditLog(manager, {
      libraryId: input.libraryId,
      actorId: input.actorId,
      operation: 'SECURITY_POLICY_UPDATED',
      resourceType: 'SECURITY_POLICY',
      resourceId: input.libraryId,
      reason: `MFA=${input.mfaRequired ? 'REQUIRED' : 'OPTIONAL'}, Timeout=${input.sessionTimeoutMinutes}m, MaxAttempts=${input.maxFailedAttempts}`,
    });

    return this.mapper.toPolicyDomain(rows[0]);
  }

  private async insertAuditLog(
    manager: EntityManager,
    entry: {
      libraryId: string;
      actorId?: string;
      operation: string;
      resourceType: string;
      resourceId: string;
      reason: string | null;
    },
  ): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs
        (id, actor_id, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, library_id)
       VALUES ($1::uuid, $2::uuid, $3, NOW(), 'SUCCESS', $4, $5, $6::uuid, $7, $8::uuid)`,
      [
        randomUUID(),
        entry.actorId ?? null,
        entry.operation,
        entry.resourceType,
        entry.resourceId,
        randomUUID(),
        entry.reason,
        entry.libraryId,
      ],
    );
  }

  /**
   * [Scope: MASTER_DB] Revokes a single active session belonging to the tenant library.
   */
  async revokeSession(manager: EntityManager, libraryId: string, sessionId: string, actorId?: string): Promise<{ id: string } | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.user_sessions s
       SET status = 'REVOKED',
           revoked_at = NOW(),
           updated_at = NOW(),
           revision = s.revision + 1
       WHERE s.id = $2::uuid
         AND s.deleted_at IS NULL
         AND s.revoked_at IS NULL
         AND EXISTS (
           SELECT 1 FROM public.role_user_assignments rua
           WHERE rua.user_id = s.user_id AND rua.library_id = $1::uuid AND rua.deleted_at IS NULL
         )
       RETURNING s.id::text AS id`,
      [libraryId, sessionId],
    )) as Array<{ id: string }>;
    if (!rows[0]) return null;

    await this.insertAuditLog(manager, {
      libraryId,
      actorId,
      operation: 'SESSION_REVOKED',
      resourceType: 'USER_SESSION',
      resourceId: sessionId,
      reason: 'Single session revoked by administrator',
    });

    await this.authContext?.invalidateAllSessions();
    return rows[0];
  }

  /**
   * [Scope: MASTER_DB] Revokes all active sessions for the tenant library except the optional current session.
   */
  async revokeOtherSessions(
    manager: EntityManager,
    libraryId: string,
    exceptSessionId?: string,
    actorId?: string,
  ): Promise<{ revokedCount: number }> {
    const params: unknown[] = [libraryId];
    let exceptSql = '';
    if (exceptSessionId) {
      params.push(exceptSessionId);
      exceptSql = ` AND s.id <> $${params.length}::uuid`;
    }
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.user_sessions s
       SET status = 'REVOKED',
           revoked_at = NOW(),
           updated_at = NOW(),
           revision = s.revision + 1
       WHERE s.deleted_at IS NULL
         AND s.revoked_at IS NULL
         AND LOWER(s.status) = 'active'
         AND EXISTS (
           SELECT 1 FROM public.role_user_assignments rua
           WHERE rua.user_id = s.user_id AND rua.library_id = $1::uuid AND rua.deleted_at IS NULL
         )${exceptSql}
       RETURNING s.id::text AS id`,
      params,
    )) as Array<{ id: string }>;

    if (rows.length > 0) {
      await this.insertAuditLog(manager, {
        libraryId,
        actorId,
        operation: 'OTHER_SESSIONS_REVOKED',
        resourceType: 'USER_SESSION',
        resourceId: libraryId,
        reason: `Revoked ${rows.length} active session(s)`,
      });
      await this.authContext?.invalidateAllSessions();
    }

    return { revokedCount: rows.length };
  }

  /**
   * [Scope: MASTER_DB] Locks or unlocks a user account scoped to the tenant library and appends an audit record.
   */
  async updateUserLockStatus(
    manager: EntityManager,
    input: {
      libraryId: string;
      targetUserId: string;
      status: 'ACTIVE' | 'LOCKED';
      reason?: string;
      actorId?: string;
    },
  ): Promise<AdminSettingsSecurityManagedUserDomain | null> {
    const cleanReason = input.reason?.trim() || (input.status === 'LOCKED' ? 'Locked by administrator' : null);
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.users u
       SET status = $3,
           locked_at = CASE WHEN $3 = 'LOCKED' THEN NOW() ELSE NULL END,
           lock_reason = CASE WHEN $3 = 'LOCKED' THEN $4 ELSE NULL END,
           updated_at = NOW(),
           revision = u.revision + 1
       WHERE u.id = $2::uuid
         AND u.deleted_at IS NULL
         AND EXISTS (
           SELECT 1 FROM public.role_user_assignments rua
           WHERE rua.user_id = u.id AND rua.library_id = $1::uuid AND rua.deleted_at IS NULL
         )
       RETURNING u.id::text AS id, u.display_name, u.email, u.status, u.locked_at, u.lock_reason,
                 COALESCE(
                   (SELECT r.name
                    FROM public.role_user_assignments rua2
                    INNER JOIN public.roles r ON r.id = rua2.role_id AND r.deleted_at IS NULL
                    WHERE rua2.user_id = u.id AND rua2.library_id = $1::uuid AND rua2.deleted_at IS NULL
                    ORDER BY rua2.created_at DESC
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
         WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL`,
        [input.targetUserId],
      );
    }

    await this.insertAuditLog(manager, {
      libraryId: input.libraryId,
      actorId: input.actorId,
      operation: input.status === 'LOCKED' ? 'ACCOUNT_LOCKED' : 'ACCOUNT_UNLOCKED',
      resourceType: 'USER_ACCOUNT',
      resourceId: input.targetUserId,
      reason: cleanReason,
    });

    await this.authContext?.invalidateUser(input.targetUserId);
    return this.mapper.toManagedUserDomain(rows[0]);
  }
}
