// RESPONSIBILITY: Parameterized command repository for org security policy, self-service MFA, safe session revocation, and password rotation.
// FLOW: ManagerSettingsSecurityService -> ManagerSettingsSecurityRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Optional } from '@nestjs/common';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';
import { MANAGER_SECURITY_EVENTS } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-constants/manager-settings-security.constants.js';
import { ManagerSettingsSecurityValidationException } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-exceptions/manager-settings-security.exceptions.js';
import { extractSecurityReturningRows } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-mappers/manager-settings-security.mapper.js';
import { recordSecurityAuditAndOutbox } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-repositories/manager-settings-security-audit.helper.js';
import {
  beginActorMfaSetup,
  disableActorMfa,
  verifyAndEnableActorMfa,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-repositories/manager-settings-security-mfa.helper.js';
import {
  readPlatformPasswordPolicy,
  readSecurityOverview,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-repositories/manager-settings-security-read.repository.js';
import { assertSecurityBranchBelongsToLibrary } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerPasswordPolicyRuleDomain,
  ManagerSettingsSecurityOverviewDomain,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-domain/manager-settings-security.domain.js';
import type { UpdateManagerSecurityPolicyDto } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-dto/manager-settings-security.dto.js';
import type { ManagerSecurityActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-types/manager-settings-security.types.js';

/** [Scope: TENANT_DB] Repository for manager security policy, sessions, MFA, and credentials. */
@Injectable()
export class ManagerSettingsSecurityRepository {
  constructor(
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  getSecurityOverview(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    actorUserId?: string,
    currentSessionId?: string,
    limit = 50,
    offset = 0,
    sessionLimit = 50,
    sessionOffset = 0,
  ): Promise<ManagerSettingsSecurityOverviewDomain> {
    return readSecurityOverview(manager, libraryId, branchId, actorUserId, currentSessionId, limit, offset, sessionLimit, sessionOffset);
  }
  getPlatformPasswordPolicy(manager: EntityManager): Promise<ManagerPasswordPolicyRuleDomain> {
    return readPlatformPasswordPolicy(manager);
  }
  async invalidateSessionAfterCommit(actorUserId: string, sessionId: string): Promise<void> { await this.authContext?.invalidateSession(actorUserId, sessionId); }
  async invalidateUserAfterCommit(actorUserId: string): Promise<void> { await this.authContext?.invalidateUser(actorUserId); }

  async updateSecurityPolicy(
    manager: EntityManager, libraryId: string, dto: UpdateManagerSecurityPolicyDto, scopedBranchId: string | undefined, actor: ManagerSecurityActorContext,
  ): Promise<ManagerSettingsSecurityOverviewDomain> {
    if (scopedBranchId) await assertSecurityBranchBelongsToLibrary(manager, libraryId, scopedBranchId);
    let policyId: string | null = null;
    let prevMfa: boolean | null = null;
    let prevTimeout: number | null = null;
    if (dto.mfaRequired !== undefined || dto.sessionTimeoutMinutes !== undefined) {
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
              SET mfa_required = COALESCE($3, mfa_required), session_timeout_minutes = COALESCE($4, session_timeout_minutes),
                  revision = revision + 1, updated_at = NOW()
            WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
          [libraryId, policyId, dto.mfaRequired ?? null, dto.sessionTimeoutMinutes ?? null],
        );
      } else {
        policyId = randomUUID();
        const upserted = extractSecurityReturningRows<{ id: string }>(await manager.query(
          `INSERT INTO public.admin_security_policies (id, library_id, mfa_required, session_timeout_minutes, max_failed_attempts, ip_allowlist, revision)
           VALUES ($1::uuid, $2::uuid, COALESCE($3::boolean, false), COALESCE($4::int, 60), 5, '[]'::jsonb, 0)
           ON CONFLICT (library_id) WHERE deleted_at IS NULL DO UPDATE SET
             mfa_required = COALESCE($3::boolean, admin_security_policies.mfa_required),
             session_timeout_minutes = COALESCE($4::int, admin_security_policies.session_timeout_minutes),
             revision = admin_security_policies.revision + 1, updated_at = NOW()
           RETURNING id::text AS id`,
          [policyId, libraryId, dto.mfaRequired ?? null, dto.sessionTimeoutMinutes ?? null],
        ));
        policyId = upserted[0]?.id ?? policyId;
      }
    }
    const aggId = policyId ?? randomUUID();
    await recordSecurityAuditAndOutbox(manager, {
      actor, libraryId, operation: 'SECURITY_POLICY_UPDATED', resourceType: 'admin_security_policies', resourceId: aggId,
      detail: 'Updated organization security policy preferences',
      oldValue: { mfaRequired: prevMfa, sessionTimeoutMinutes: prevTimeout },
      newValue: { mfaRequired: dto.mfaRequired ?? prevMfa, sessionTimeoutMinutes: dto.sessionTimeoutMinutes ?? prevTimeout },
      eventType: MANAGER_SECURITY_EVENTS.POLICY_UPDATED, aggregateId: aggId,
      eventPayload: { policyId: aggId, mfaRequired: dto.mfaRequired ?? prevMfa, sessionTimeoutMinutes: dto.sessionTimeoutMinutes ?? prevTimeout },
    });
    return readSecurityOverview(manager, libraryId, scopedBranchId, actor.actorId, actor.sessionId);
  }

  async setupActorMfa(manager: EntityManager, actorUserId: string): Promise<{ secretKey: string; qrPayload: string }> {
    const userRows = (await manager.query(`SELECT email FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [actorUserId])) as Array<{ email?: string | null }>;
    return beginActorMfaSetup(manager, actorUserId, userRows[0]?.email ?? undefined);
  }

  async enableActorMfa(manager: EntityManager, libraryId: string, actor: ManagerSecurityActorContext, actorUserId: string, totpCode: string): Promise<string[] | null> {
    const backupCodes = await verifyAndEnableActorMfa(manager, actorUserId, totpCode, libraryId);
    if (!backupCodes) return null;
    await recordSecurityAuditAndOutbox(manager, {
      actor, libraryId, operation: 'MFA_ENABLED', resourceType: 'users', resourceId: actorUserId,
      detail: 'Manager verified TOTP and enabled 2FA', oldValue: { mfaEnabled: false }, newValue: { mfaEnabled: true, backupCodesGenerated: backupCodes.length },
      eventType: MANAGER_SECURITY_EVENTS.MFA_ENABLED, aggregateId: actorUserId, eventPayload: { userId: actorUserId, mfaEnabled: true, backupCodesGenerated: backupCodes.length },
    });
    return backupCodes;
  }

  async disableActorMfa(manager: EntityManager, libraryId: string, actor: ManagerSecurityActorContext, actorUserId: string, totpCode?: string): Promise<boolean> {
    const ok = await disableActorMfa(manager, actorUserId, totpCode);
    if (!ok) return false;
    await recordSecurityAuditAndOutbox(manager, {
      actor, libraryId, operation: 'MFA_DISABLED', resourceType: 'users', resourceId: actorUserId,
      detail: 'Manager disabled 2FA', oldValue: { mfaEnabled: true }, newValue: { mfaEnabled: false },
      eventType: MANAGER_SECURITY_EVENTS.MFA_DISABLED, aggregateId: actorUserId, eventPayload: { userId: actorUserId, mfaEnabled: false },
    });
    return true;
  }

  async revokeSession(manager: EntityManager, libraryId: string, actor: ManagerSecurityActorContext, actorUserId: string, sessionId: string): Promise<{ revokedSessionId: string } | null> {
    if (actor.sessionId && actor.sessionId.toLowerCase() === sessionId.toLowerCase()) {
      throw new ManagerSettingsSecurityValidationException('Cannot revoke the current active session. Use logout instead.');
    }
    const rows = extractSecurityReturningRows<{ id: string }>(
      await manager.query(
        `UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = NOW(), updated_at = NOW(), revision = revision + 1
          WHERE id = $1::uuid AND user_id = $2::uuid AND deleted_at IS NULL AND revoked_at IS NULL RETURNING id::text AS id`,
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

  async revokeOtherSessions(manager: EntityManager, libraryId: string, actor: ManagerSecurityActorContext, actorUserId: string, exceptSessionId?: string): Promise<{ revokedCount: number }> {
    if (!exceptSessionId) {
      throw new ManagerSettingsSecurityValidationException('Current session identifier is required to revoke other sessions safely.');
    }
    const rows = extractSecurityReturningRows<{ id: string }>(
      await manager.query(
        `UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = NOW(), updated_at = NOW(), revision = revision + 1
          WHERE user_id = $1::uuid AND id <> $2::uuid AND deleted_at IS NULL AND revoked_at IS NULL AND LOWER(status) = 'active'
          RETURNING id::text AS id`,
        [actorUserId, exceptSessionId],
      ),
    );
    await recordSecurityAuditAndOutbox(manager, {
      actor, libraryId, operation: 'OTHER_SESSIONS_REVOKED', resourceType: 'user_sessions', resourceId: actorUserId,
      detail: `Revoked ${rows.length} other session(s)`, oldValue: {}, newValue: { revokedCount: rows.length },
      eventType: MANAGER_SECURITY_EVENTS.OTHER_SESSIONS_REVOKED, aggregateId: actorUserId, eventPayload: { revokedCount: rows.length },
    });
    return { revokedCount: rows.length };
  }

  async lockUserForPasswordUpdate(manager: EntityManager, userId: string): Promise<{ id: string; password_hash: string | null } | undefined> {
    const rows = (await manager.query(`SELECT id::text AS id, password_hash FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1 FOR UPDATE`, [userId])) as Array<{ id: string; password_hash: string | null }>;
    return rows[0];
  }

  async updateUserPassword(manager: EntityManager, libraryId: string, actor: ManagerSecurityActorContext, userId: string, newHash: string): Promise<number> {
    await manager.query(
      `UPDATE public.users SET password_hash = $1, is_temporary_password = false, password_changed_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE id = $2::uuid AND deleted_at IS NULL`,
      [newHash, userId],
    );
    const revParams: unknown[] = [userId];
    const exceptClause = actor.sessionId ? (revParams.push(actor.sessionId), ` AND id <> $2::uuid`) : '';
    const revoked = extractSecurityReturningRows<{ id: string }>(
      await manager.query(
        `UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = NOW(), updated_at = NOW(), revision = revision + 1
          WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL AND LOWER(status) = 'active'${exceptClause}
          RETURNING id::text AS id`,
        revParams,
      ),
    );
    await recordSecurityAuditAndOutbox(manager, {
      actor, libraryId, operation: 'PASSWORD_CHANGED', resourceType: 'users', resourceId: userId,
      detail: 'Manager password updated (credentials redacted)', oldValue: {},
      newValue: { passwordChanged: true, mustChangePassword: false, revokedSessionsCount: revoked.length },
      eventType: MANAGER_SECURITY_EVENTS.PASSWORD_CHANGED, aggregateId: userId,
      eventPayload: { userId, mustChangePassword: false, revokedSessionsCount: revoked.length },
    });
    return revoked.length;
  }
}
