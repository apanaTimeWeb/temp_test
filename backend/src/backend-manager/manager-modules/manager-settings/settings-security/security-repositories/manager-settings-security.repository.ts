// RESPONSIBILITY: Parameterized command repository for security policy, MFA, sessions, and password updates.
// FLOW: ManagerSettingsSecurityService -> ManagerSettingsSecurityRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Inject, Injectable, Optional } from '@nestjs/common';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';
import { MANAGER_SECURITY_EVENTS } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-constants/manager-settings-security.constants.js';
import { extractSecurityReturningRows } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-mappers/manager-settings-security.mapper.js';
import { recordSecurityAuditAndOutbox } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-repositories/manager-settings-security-audit.helper.js';
import { readSecurityOverview } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-repositories/manager-settings-security-read.repository.js';
import {
  assertSecurityBranchBelongsToLibrary,
  generateRandomBase32TotpSecret,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerSettingsSecurityOverviewDomain } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-domain/manager-settings-security.domain.js';
import type { UpdateManagerSecurityPolicyDto } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-dto/manager-settings-security.dto.js';
import type { ManagerSecurityActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-types/manager-settings-security.types.js';

/** [Scope: TENANT_DB] Repository for manager security policy, sessions, and credentials. */
@Injectable()
export class ManagerSettingsSecurityRepository {
  constructor(
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  getSecurityOverview(manager: EntityManager, libraryId: string, branchId?: string, actorUserId?: string, currentSessionId?: string, limit = 50, offset = 0): Promise<ManagerSettingsSecurityOverviewDomain> {
    return readSecurityOverview(manager, libraryId, branchId, actorUserId, currentSessionId, limit, offset);
  }
  async invalidateSessionAfterCommit(actorUserId: string, sessionId: string): Promise<void> { await this.authContext?.invalidateSession(actorUserId, sessionId); }
  async invalidateUserAfterCommit(actorUserId: string): Promise<void> { await this.authContext?.invalidateUser(actorUserId); }

  async updateSecurityPolicy(
    manager: EntityManager,
    libraryId: string,
    dto: UpdateManagerSecurityPolicyDto,
    scopedBranchId: string | undefined,
    actor: ManagerSecurityActorContext,
  ): Promise<ManagerSettingsSecurityOverviewDomain> {
    if (scopedBranchId) await assertSecurityBranchBelongsToLibrary(manager, libraryId, scopedBranchId);
    const requestedMfa = dto.mfaRequired ?? dto.twoFactorEnabled;
    let policyId: string | null = null;
    let prevMfa: boolean | null = null;
    let prevTimeout: number | null = null;

    if (dto.mfaRequired !== undefined || dto.sessionTimeoutMinutes !== undefined || dto.twoFactorEnabled !== undefined) {
      const existing = (await manager.query(
        `SELECT id, mfa_required, session_timeout_minutes FROM public.admin_security_policies WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1 FOR UPDATE`,
        [libraryId],
      )) as Array<{ id: string; mfa_required: boolean; session_timeout_minutes: number }>;

      if (existing[0]) {
        policyId = existing[0].id;
        prevMfa = existing[0].mfa_required;
        prevTimeout = existing[0].session_timeout_minutes;
        await manager.query(
          `UPDATE public.admin_security_policies
              SET mfa_required = COALESCE($3, mfa_required),
                  session_timeout_minutes = COALESCE($4, session_timeout_minutes),
                  revision = revision + 1,
                  updated_at = NOW()
            WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
          [libraryId, policyId, requestedMfa ?? null, dto.sessionTimeoutMinutes ?? null],
        );
      } else {
        policyId = randomUUID();
        await manager.query(
          `INSERT INTO public.admin_security_policies (id, library_id, mfa_required, session_timeout_minutes, max_failed_attempts, ip_allowlist)
           VALUES ($1::uuid, $2::uuid, $3, $4, 5, '[]'::jsonb)`,
          [policyId, libraryId, requestedMfa ?? false, dto.sessionTimeoutMinutes ?? 60],
        );
      }
    }

    if (actor.actorId && requestedMfa !== undefined) {
      const existingMfa = (await manager.query(
        `SELECT id FROM public.user_mfa_enrollments WHERE user_id = $1::uuid AND method = 'TOTP' AND deleted_at IS NULL ORDER BY created_at DESC, id DESC LIMIT 1 FOR UPDATE`,
        [actor.actorId],
      )) as Array<{ id: string }>;
      const nextStatus = requestedMfa ? 'ACTIVE' : 'DISABLED';

      if (existingMfa[0]) {
        await manager.query(
          `UPDATE public.user_mfa_enrollments
              SET status = $2,
                  enrolled_at = CASE WHEN $2 = 'ACTIVE' THEN COALESCE(enrolled_at, NOW()) ELSE enrolled_at END,
                  last_verified_at = CASE WHEN $2 = 'ACTIVE' THEN NOW() ELSE last_verified_at END,
                  updated_at = NOW()
            WHERE id = $1::uuid`,
          [existingMfa[0].id, nextStatus],
        );
      } else {
        await manager.query(
          `INSERT INTO public.user_mfa_enrollments (id, user_id, method, status, enrolled_at, last_verified_at, secret_ref)
           VALUES ($1::uuid, $2::uuid, 'TOTP', $3, CASE WHEN $3 = 'ACTIVE' THEN NOW() ELSE NULL END, CASE WHEN $3 = 'ACTIVE' THEN NOW() ELSE NULL END, $4)`,
          [randomUUID(), actor.actorId, nextStatus, generateRandomBase32TotpSecret()],
        );
      }
    }

    const aggId = policyId ?? randomUUID();
    await recordSecurityAuditAndOutbox(manager, {
      actor, libraryId, operation: 'SECURITY_POLICY_UPDATED', resourceType: 'admin_security_policies', resourceId: aggId,
      detail: 'Updated manager security policy preferences',
      oldValue: { mfaRequired: prevMfa, sessionTimeoutMinutes: prevTimeout },
      newValue: { mfaRequired: requestedMfa ?? prevMfa, sessionTimeoutMinutes: dto.sessionTimeoutMinutes ?? prevTimeout },
      eventType: MANAGER_SECURITY_EVENTS.POLICY_UPDATED, aggregateId: aggId,
      eventPayload: { policyId: aggId, mfaRequired: requestedMfa ?? prevMfa, sessionTimeoutMinutes: dto.sessionTimeoutMinutes ?? prevTimeout },
    });

    return readSecurityOverview(manager, libraryId, scopedBranchId, actor.actorId, actor.sessionId);
  }

  async revokeSession(
    manager: EntityManager,
    libraryId: string,
    actor: ManagerSecurityActorContext,
    actorUserId: string,
    sessionId: string,
  ): Promise<{ revokedSessionId: string } | null> {
    const rows = extractSecurityReturningRows<{ id: string }>(
      await manager.query(
        `UPDATE public.user_sessions
            SET status = 'REVOKED', revoked_at = NOW(), updated_at = NOW(), revision = revision + 1
          WHERE id = $1::uuid AND user_id = $2::uuid AND deleted_at IS NULL AND revoked_at IS NULL
          RETURNING id::text AS id`,
        [sessionId, actorUserId],
      ),
    );
    if (!rows[0]) return null;
    await recordSecurityAuditAndOutbox(manager, {
      actor, libraryId, operation: 'SESSION_REVOKED', resourceType: 'user_sessions', resourceId: rows[0].id,
      detail: `Revoked session ${rows[0].id}`, oldValue: { status: 'ACTIVE' }, newValue: { status: 'REVOKED' },
      eventType: MANAGER_SECURITY_EVENTS.SESSION_REVOKED, aggregateId: rows[0].id, eventPayload: { revokedSessionId: rows[0].id },
    });
    return { revokedSessionId: rows[0].id };
  }

  async revokeOtherSessions(
    manager: EntityManager,
    libraryId: string,
    actor: ManagerSecurityActorContext,
    actorUserId: string,
    exceptSessionId?: string,
  ): Promise<{ revokedCount: number }> {
    const params: unknown[] = [actorUserId];
    const exceptClause = exceptSessionId ? (params.push(exceptSessionId), ` AND id <> $2::uuid`) : '';
    const rows = extractSecurityReturningRows<{ id: string }>(
      await manager.query(
        `UPDATE public.user_sessions
            SET status = 'REVOKED', revoked_at = NOW(), updated_at = NOW(), revision = revision + 1
          WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL AND LOWER(status) = 'active'${exceptClause}
          RETURNING id::text AS id`,
        params,
      ),
    );
    await recordSecurityAuditAndOutbox(manager, {
      actor, libraryId, operation: 'OTHER_SESSIONS_REVOKED', resourceType: 'user_sessions', resourceId: actorUserId,
      detail: `Revoked ${rows.length} other session(s)`, oldValue: {}, newValue: { revokedCount: rows.length },
      eventType: MANAGER_SECURITY_EVENTS.OTHER_SESSIONS_REVOKED, aggregateId: actorUserId, eventPayload: { revokedCount: rows.length },
    });
    return { revokedCount: rows.length };
  }

  // DB-BOUNDARY-NOTE (Rule 39A): public.users lives in MASTER_DB in split-DB deployments.
  // Route lockUserForPasswordUpdate/updateUserPassword via MASTER_DB DataSource before splitting DBs.
  async lockUserForPasswordUpdate(manager: EntityManager, userId: string): Promise<{ id: string; password_hash: string | null } | undefined> {
    const rows = (await manager.query(
      `SELECT id::text AS id, password_hash FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
      [userId],
    )) as Array<{ id: string; password_hash: string | null }>;
    return rows[0];
  }

  async updateUserPassword(manager: EntityManager, libraryId: string, actor: ManagerSecurityActorContext, userId: string, newHash: string): Promise<void> {
    await manager.query(
      `UPDATE public.users SET password_hash = $1, is_temporary_password = false, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE id = $2::uuid AND deleted_at IS NULL`,
      [newHash, userId],
    );
    await recordSecurityAuditAndOutbox(manager, {
      actor, libraryId, operation: 'PASSWORD_CHANGED', resourceType: 'users', resourceId: userId,
      detail: 'Manager password updated (credentials redacted)', oldValue: {}, newValue: { passwordChanged: true, mustChangePassword: false },
      eventType: MANAGER_SECURITY_EVENTS.PASSWORD_CHANGED, aggregateId: userId, eventPayload: { userId, mustChangePassword: false },
    });
  }
}
