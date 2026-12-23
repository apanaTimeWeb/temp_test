// RESPONSIBILITY: Fail-closed PostgreSQL repository for users-security-accounts (Rule 50 outbox, post-commit cache invalidation, safe PG error mapping).
// FLOW: SuperadminUsersSecurityAccountsGovernanceService -> SuperadminUsersSecurityAccountsGovernanceRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { SUPERADMIN_USERS_SECURITY_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-constants/superadmin-users-roles-permissions-constants.js';
import {
  SuperadminUsersSecurityAccountsInternalException,
  SuperadminUsersSecurityAccountsNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-exceptions/superadmin-users-security-accounts-exceptions.js';
import {
  UUID_REGEX, appendSecurityAuditAndOutboxTx, mapSecurityPgError,
  type LockedAccountEntry, type MfaResetResult, type PasswordResetResult, type SecurityAccountsRepositoryPort,
  type SecurityActorContext, type SessionRevokeResult, type TempElevationEntry,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-repositories/superadmin-users-security-accounts-governance.helpers.js';

export type {
  LockedAccountEntry, MfaResetResult, PasswordResetResult, SecurityAccountsRepositoryPort,
  SecurityActorContext, SessionRevokeResult, TempElevationEntry,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-repositories/superadmin-users-security-accounts-governance.helpers.js';

@Injectable()
export class SuperadminUsersSecurityAccountsGovernanceRepository implements SecurityAccountsRepositoryPort {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminUsersSecurityAccountsInternalException('USERS.SECURITY_ACCOUNTS.DATASOURCE_UNAVAILABLE');
  }

  async saveLockAsync(entry: LockedAccountEntry, actor?: SecurityActorContext): Promise<LockedAccountEntry> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_security_account_locks (user_id, locked, reason, locked_at, updated_at) VALUES ($1, $2, $3, $4::timestamptz, NOW())
           ON CONFLICT (user_id) DO UPDATE SET locked = EXCLUDED.locked, reason = EXCLUDED.reason, locked_at = EXCLUDED.locked_at, updated_at = NOW()`,
          [entry.userId, entry.locked, entry.reason, entry.lockedAt],
        );
        if (UUID_REGEX.test(entry.userId)) {
          await tx.query(`UPDATE public.users SET status = $2, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE id = $1::uuid AND deleted_at IS NULL`, [entry.userId, entry.locked ? 'LOCKED' : 'ACTIVE']);
          if (entry.locked) {
            await tx.query(`UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL`, [entry.userId]);
          }
          await tx.query(
            `INSERT INTO public.user_login_attempts (id, user_id, occurred_at, ip_address, device, browser, status, failure_reason) VALUES ($1::uuid, $2::uuid, CURRENT_TIMESTAMP, NULL, 'SuperAdmin Console', 'Security Gateway', $3, $4)`,
            [randomUUID(), entry.userId, entry.locked ? 'FAILED' : 'SUCCESS', entry.locked ? `Account locked by SuperAdmin: ${entry.reason}` : 'Account unlocked by SuperAdmin'],
          );
        }
        await appendSecurityAuditAndOutboxTx(tx, {
          actor, operation: entry.locked ? 'SECURITY_ACCOUNT_LOCKED' : 'SECURITY_ACCOUNT_UNLOCKED',
          eventType: entry.locked ? SUPERADMIN_USERS_SECURITY_EVENTS.LOCKED : SUPERADMIN_USERS_SECURITY_EVENTS.UNLOCKED,
          resourceType: 'USER_SECURITY_ACCOUNT', resourceId: entry.userId, payload: { ...entry, actorId: actor?.actorId ?? null },
        });
      });
      await this.authContext?.invalidateUser(entry.userId);
      return entry;
    } catch (error) { mapSecurityPgError(error, 'USERS.SECURITY_ACCOUNTS.QUERY_FAILED'); }
  }

  async saveElevationAsync(entry: TempElevationEntry, actor?: SecurityActorContext): Promise<TempElevationEntry> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_security_account_elevations (user_id, elevated_role, expires_at, justification, updated_at) VALUES ($1, $2, $3::timestamptz, $4, NOW())
           ON CONFLICT (user_id) DO UPDATE SET elevated_role = EXCLUDED.elevated_role, expires_at = EXCLUDED.expires_at, justification = EXCLUDED.justification, updated_at = NOW()`,
          [entry.userId, entry.elevatedRole, entry.expiresAt, entry.justification],
        );
        await appendSecurityAuditAndOutboxTx(tx, {
          actor, operation: 'SECURITY_TEMP_ELEVATION_GRANTED', eventType: SUPERADMIN_USERS_SECURITY_EVENTS.ELEVATION_GRANTED,
          resourceType: 'USER_SECURITY_ACCOUNT', resourceId: entry.userId, payload: { ...entry, actorId: actor?.actorId ?? null },
        });
      });
      await this.authContext?.invalidateUser(entry.userId);
      return entry;
    } catch (error) { mapSecurityPgError(error, 'USERS.SECURITY_ACCOUNTS.QUERY_FAILED'); }
  }

  async getLockAsync(userId: string): Promise<LockedAccountEntry | undefined> {
    try {
      const rows = (await this.assertReadableSource().query(`SELECT user_id, locked, reason, locked_at FROM public.superadmin_security_account_locks WHERE user_id = $1 LIMIT 1`, [userId])) as Array<{ user_id: string; locked: boolean; reason: string; locked_at: Date | string }>;
      const row = rows[0];
      return row ? { userId: String(row.user_id), locked: Boolean(row.locked), reason: String(row.reason ?? ''), lockedAt: row.locked_at instanceof Date ? row.locked_at.toISOString() : String(row.locked_at ?? '') } : undefined;
    } catch (error) { mapSecurityPgError(error, 'USERS.SECURITY_ACCOUNTS.QUERY_FAILED'); }
  }

  async getElevationAsync(userId: string): Promise<TempElevationEntry | undefined> {
    try {
      const rows = (await this.assertReadableSource().query(`SELECT user_id, elevated_role, expires_at, justification FROM public.superadmin_security_account_elevations WHERE user_id = $1 LIMIT 1`, [userId])) as Array<{ user_id: string; elevated_role: string; expires_at: Date | string; justification: string }>;
      const row = rows[0];
      return row ? { userId: String(row.user_id), elevatedRole: String(row.elevated_role ?? 'Staff'), expiresAt: row.expires_at instanceof Date ? row.expires_at.toISOString() : String(row.expires_at ?? ''), justification: String(row.justification ?? '') } : undefined;
    } catch (error) { mapSecurityPgError(error, 'USERS.SECURITY_ACCOUNTS.QUERY_FAILED'); }
  }

  async triggerPasswordResetAsync(userId: string, actor: SecurityActorContext): Promise<PasswordResetResult> {
    const ds = this.assertReadableSource();
    try {
      return await ds.transaction(async (tx) => {
        let email = '';
        if (UUID_REGEX.test(userId)) {
          const raw = await tx.query(`UPDATE public.users SET is_temporary_password = true, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE id = $1::uuid AND deleted_at IS NULL RETURNING email`, [userId]);
          const rows = (Array.isArray(raw) && Array.isArray(raw[0]) ? raw[0] : raw) as Array<{ email: string }>;
          if (rows.length === 0) throw new SuperadminUsersSecurityAccountsNotFoundException(userId);
          email = rows[0].email;
        }
        const message = email ? `Password reset invitation link dispatched to ${email}` : `Password reset invitation link dispatched for user ${userId}`;
        await appendSecurityAuditAndOutboxTx(tx, {
          actor, operation: 'SECURITY_PASSWORD_RESET_DISPATCHED', eventType: SUPERADMIN_USERS_SECURITY_EVENTS.PASSWORD_RESET,
          resourceType: 'USER_SECURITY_ACCOUNT', resourceId: userId, payload: { userId, email, actorId: actor.actorId },
        });
        return { userId, email, dispatched: true, message };
      });
    } catch (error) { mapSecurityPgError(error, 'USERS.SECURITY_ACCOUNTS.PASSWORD_RESET_FAILED'); }
  }

  async resetMfaAsync(userId: string, actor: SecurityActorContext): Promise<MfaResetResult> {
    const ds = this.assertReadableSource();
    try {
      return await ds.transaction(async (tx) => {
        if (UUID_REGEX.test(userId)) {
          await tx.query(`UPDATE public.user_mfa_enrollments SET status = 'RESET', secret_ref = NULL, last_verified_at = NULL, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1::uuid AND deleted_at IS NULL`, [userId]);
        }
        await appendSecurityAuditAndOutboxTx(tx, {
          actor, operation: 'SECURITY_MFA_RESET', eventType: SUPERADMIN_USERS_SECURITY_EVENTS.MFA_RESET,
          resourceType: 'USER_SECURITY_ACCOUNT', resourceId: userId, payload: { userId, mfaEnabled: false, actorId: actor.actorId },
        });
        return { userId, mfaEnabled: false, mfaVerified: false };
      });
    } catch (error) { mapSecurityPgError(error, 'USERS.SECURITY_ACCOUNTS.MFA_RESET_FAILED'); }
  }

  async revokeSessionAsync(userId: string, sessionId: string, actor: SecurityActorContext): Promise<SessionRevokeResult> {
    const ds = this.assertReadableSource();
    try {
      const result = await ds.transaction(async (tx) => {
        let revokedCount = 0;
        if (UUID_REGEX.test(userId) && UUID_REGEX.test(sessionId)) {
          const raw = await tx.query(`UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE id = $1::uuid AND user_id = $2::uuid AND deleted_at IS NULL AND revoked_at IS NULL RETURNING id`, [sessionId, userId]);
          const rows = (Array.isArray(raw) && Array.isArray(raw[0]) ? raw[0] : raw) as Array<{ id: string }>;
          revokedCount = rows.length;
        }
        await appendSecurityAuditAndOutboxTx(tx, {
          actor, operation: 'SECURITY_SESSION_REVOKED', eventType: SUPERADMIN_USERS_SECURITY_EVENTS.SESSION_REVOKED,
          resourceType: 'USER_SESSION', resourceId: sessionId, payload: { userId, sessionId, revokedCount, actorId: actor.actorId },
        });
        return { userId, sessionId, revokedCount };
      });
      await this.authContext?.invalidateSession(userId, sessionId);
      return result;
    } catch (error) { mapSecurityPgError(error, 'USERS.SECURITY_ACCOUNTS.SESSION_REVOKE_FAILED'); }
  }

  async revokeAllSessionsAsync(userId: string, actor: SecurityActorContext): Promise<SessionRevokeResult> {
    const ds = this.assertReadableSource();
    try {
      const result = await ds.transaction(async (tx) => {
        let revokedCount = 0;
        if (UUID_REGEX.test(userId)) {
          const raw = await tx.query(`UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL RETURNING id`, [userId]);
          const rows = (Array.isArray(raw) && Array.isArray(raw[0]) ? raw[0] : raw) as Array<{ id: string }>;
          revokedCount = rows.length;
        }
        await appendSecurityAuditAndOutboxTx(tx, {
          actor, operation: 'SECURITY_ALL_SESSIONS_REVOKED', eventType: SUPERADMIN_USERS_SECURITY_EVENTS.ALL_SESSIONS_REVOKED,
          resourceType: 'USER_SECURITY_ACCOUNT', resourceId: userId, payload: { userId, revokedCount, actorId: actor.actorId },
        });
        return { userId, revokedCount };
      });
      await this.authContext?.invalidateUser(userId);
      return result;
    } catch (error) { mapSecurityPgError(error, 'USERS.SECURITY_ACCOUNTS.SESSION_REVOKE_ALL_FAILED'); }
  }
}
