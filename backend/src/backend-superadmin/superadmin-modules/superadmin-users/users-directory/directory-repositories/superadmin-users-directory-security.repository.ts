// RESPONSIBILITY: Fail-closed PostgreSQL repository for per-user security controls inside users-directory (Rule 75 <= 200L).
// FLOW: SuperadminUsersDirectorySecurityService -> SuperadminUsersDirectorySecurityRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { SUPERADMIN_USERS_DIRECTORY_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-events.constants.js';
import {
  SuperadminUsersDirectoryInternalException,
  SuperadminUsersDirectoryNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-exceptions/superadmin-users-directory-exceptions.js';
import { mapDirectoryPgError } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.helpers.js';
import {
  appendSecurityAuditAndOutboxTx,
  mapUserSecurityDetail,
  unwrapSecurityRows,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-security.helpers.js';
import type {
  DirectoryUserSecurityDetail,
  UsersDirectoryActorContext,
  UsersDirectorySecurityRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

@Injectable()
export class SuperadminUsersDirectorySecurityRepository implements UsersDirectorySecurityRepositoryPort {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  private assertReady(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminUsersDirectoryInternalException('USERS.DIRECTORY.DATASOURCE_UNAVAILABLE');
  }

  async getSecurityDetailAsync(userId: string): Promise<DirectoryUserSecurityDetail> {
    const ds = this.assertReady();
    try {
      const userRows = unwrapSecurityRows<Record<string, unknown>>(
        await ds.query(
          `SELECT u.id::text AS id, u.email, COALESCE(NULLIF(BTRIM(u.display_name), ''), u.username, u.email) AS display_name,
                  u.status, COALESCE(u.is_temporary_password, false) AS is_temporary_password,
                  COALESCE(lk.locked, false) AS lock_flag, lk.reason AS lock_reason,
                  EXISTS (SELECT 1 FROM public.user_mfa_enrollments mfa WHERE mfa.user_id = u.id AND mfa.deleted_at IS NULL AND UPPER(COALESCE(mfa.status, '')) IN ('ACTIVE', 'VERIFIED', 'ENROLLED')) AS mfa_enabled
           FROM public.users u LEFT JOIN public.superadmin_security_account_locks lk ON lk.user_id = u.id::text
           WHERE u.id = $1::uuid AND u.deleted_at IS NULL LIMIT 1`,
          [userId],
        ),
      );
      if (!userRows[0]) throw new SuperadminUsersDirectoryNotFoundException(userId);
      const [sessionRows, attemptRows] = await Promise.all([
        ds.query(
          `SELECT id::text AS session_id, COALESCE(NULLIF(BTRIM(device), ''), 'Web Browser') AS device,
                  COALESCE(started_at, created_at) AS started_at, last_seen_at, expires_at
           FROM public.user_sessions
           WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL
             AND UPPER(COALESCE(status, 'ACTIVE')) = 'ACTIVE' AND (expires_at IS NULL OR expires_at > NOW())
           ORDER BY last_seen_at DESC, id ASC LIMIT 25`,
          [userId],
        ),
        ds.query(
          `SELECT id::text AS id, occurred_at, COALESCE(host(ip_address), 'Internal Audit') AS ip,
                  COALESCE(NULLIF(BTRIM(device), ''), 'Console') AS device, COALESCE(NULLIF(BTRIM(browser), ''), 'Web') AS browser,
                  COALESCE(NULLIF(BTRIM(location), ''), '—') AS location,
                  CASE WHEN UPPER(status) = 'SUCCESS' THEN 'SUCCESS' ELSE 'FAILED' END AS status, failure_reason
           FROM public.user_login_attempts WHERE user_id = $1::uuid ORDER BY occurred_at DESC, id DESC LIMIT 10`,
          [userId],
        ),
      ]);
      return mapUserSecurityDetail(userRows[0], unwrapSecurityRows(sessionRows), unwrapSecurityRows(attemptRows));
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.SECURITY_QUERY_FAILED'); }
  }

  async lockAccountAsync(params: { userId: string; locked: boolean; reason: string; actor: UsersDirectoryActorContext }) {
    const ds = this.assertReady();
    const lockedAt = new Date().toISOString();
    try {
      const revokedSessions = await ds.transaction(async (tx) => {
        const exists = unwrapSecurityRows<{ id: string }>(await tx.query(`SELECT id::text AS id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL FOR UPDATE`, [params.userId]));
        if (exists.length === 0) throw new SuperadminUsersDirectoryNotFoundException(params.userId);
        await tx.query(`INSERT INTO public.superadmin_security_account_locks (user_id, locked, reason, locked_at, updated_at) VALUES ($1, $2, $3, $4::timestamptz, NOW()) ON CONFLICT (user_id) DO UPDATE SET locked = EXCLUDED.locked, reason = EXCLUDED.reason, locked_at = EXCLUDED.locked_at, updated_at = NOW()`, [params.userId, params.locked, params.reason, lockedAt]);
        await tx.query(`UPDATE public.users SET status = $2, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE id = $1::uuid AND deleted_at IS NULL`, [params.userId, params.locked ? 'LOCKED' : 'ACTIVE']);
        await tx.query(`UPDATE public.superadmin_users_directory_records SET status = $2, updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL`, [params.userId, params.locked ? 'Locked' : 'Active']);
        let revoked = 0;
        if (params.locked) {
          const rev = unwrapSecurityRows<{ id: string }>(await tx.query(`UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL RETURNING id::text AS id`, [params.userId]));
          revoked = rev.length;
        } else {
          await tx.query(`UPDATE public.user_login_attempts SET status = 'RESET' WHERE user_id = $1::uuid AND status = 'FAILED'`, [params.userId]);
        }
        await tx.query(`INSERT INTO public.user_login_attempts (id, user_id, occurred_at, ip_address, device, browser, status, failure_reason) VALUES ($1::uuid, $2::uuid, CURRENT_TIMESTAMP, NULL, 'SuperAdmin Console', 'Security Gateway', $3, $4)`, [randomUUID(), params.userId, params.locked ? 'FAILED' : 'SUCCESS', params.locked ? `Account locked by SuperAdmin: ${params.reason}` : 'Account unlocked by SuperAdmin']);
        await appendSecurityAuditAndOutboxTx(tx, {
          actor: params.actor, operation: params.locked ? 'SECURITY_ACCOUNT_LOCKED' : 'SECURITY_ACCOUNT_UNLOCKED',
          eventType: params.locked ? SUPERADMIN_USERS_DIRECTORY_EVENTS.ACCOUNT_LOCKED : SUPERADMIN_USERS_DIRECTORY_EVENTS.ACCOUNT_UNLOCKED,
          resourceType: 'USER_SECURITY_ACCOUNT', resourceId: params.userId, aggregateId: params.userId,
          payload: { userId: params.userId, locked: params.locked, reason: params.reason, revokedSessions: revoked, actorId: params.actor.actorId },
        });
        return revoked;
      });
      await this.authContext?.invalidateUser(params.userId);
      return { userId: params.userId, locked: params.locked, reason: params.reason, revokedSessions, lockedAt };
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.LOCK_FAILED'); }
  }

  async markPasswordResetAsync(userId: string, actor: UsersDirectoryActorContext) {
    const ds = this.assertReady();
    try {
      const res = await ds.transaction(async (tx) => {
        const rows = unwrapSecurityRows<{ email: string }>(await tx.query(`UPDATE public.users SET is_temporary_password = true, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE id = $1::uuid AND deleted_at IS NULL RETURNING email`, [userId]));
        if (rows.length === 0) throw new SuperadminUsersDirectoryNotFoundException(userId);
        await tx.query(`UPDATE public.superadmin_users_directory_records SET is_temporary_password = true, updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL`, [userId]);
        await tx.query(`UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL`, [userId]);
        const email = String(rows[0].email ?? '');
        const message = 'Account marked for mandatory password reset on next login. Email delivery is not configured — share temporary credentials securely.';
        await appendSecurityAuditAndOutboxTx(tx, {
          actor, operation: 'SECURITY_PASSWORD_RESET_REQUIRED', eventType: SUPERADMIN_USERS_DIRECTORY_EVENTS.PASSWORD_RESET,
          resourceType: 'USER_SECURITY_ACCOUNT', resourceId: userId, aggregateId: userId,
          payload: { userId, email, emailDispatched: false, actorId: actor.actorId },
        });
        return { userId, email, temporaryPasswordRequired: true as const, emailDispatched: false as const, message };
      });
      await this.authContext?.invalidateUser(userId);
      return res;
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.PASSWORD_RESET_FAILED'); }
  }

  async resetMfaAsync(userId: string, actor: UsersDirectoryActorContext) {
    const ds = this.assertReady();
    try {
      const result = await ds.transaction(async (tx) => {
        const exists = unwrapSecurityRows<{ id: string }>(await tx.query(`SELECT id::text AS id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL FOR UPDATE`, [userId]));
        if (exists.length === 0) throw new SuperadminUsersDirectoryNotFoundException(userId);
        await tx.query(`UPDATE public.user_mfa_enrollments SET status = 'RESET', secret_ref = NULL, last_verified_at = NULL, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1::uuid AND deleted_at IS NULL`, [userId]);
        await tx.query(`DELETE FROM public.user_mfa_backup_codes WHERE user_id = $1::uuid`, [userId]);
        await tx.query(`UPDATE public.users SET mfa_enabled = false, mfa_secret_encrypted = NULL, mfa_recovery_codes_hashes = NULL, mfa_enrolled_at = NULL, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE id = $1::uuid AND deleted_at IS NULL`, [userId]);
        await tx.query(`UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL`, [userId]);
        await tx.query(`UPDATE public.superadmin_users_directory_records SET two_factor = false, updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL`, [userId]);
        await appendSecurityAuditAndOutboxTx(tx, {
          actor, operation: 'SECURITY_MFA_RESET', eventType: SUPERADMIN_USERS_DIRECTORY_EVENTS.MFA_RESET,
          resourceType: 'USER_SECURITY_ACCOUNT', resourceId: userId, aggregateId: userId,
          payload: { userId, mfaEnabled: false, actorId: actor.actorId },
        });
        return { userId, mfaEnabled: false as const };
      });
      await this.authContext?.invalidateUser(userId);
      return result;
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.MFA_RESET_FAILED'); }
  }

  async revokeSessionAsync(userId: string, sessionId: string, actor: UsersDirectoryActorContext) {
    const ds = this.assertReady();
    try {
      const revokedCount = await ds.transaction(async (tx) => {
        const exists = unwrapSecurityRows<{ id: string }>(await tx.query(`SELECT id::text AS id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL FOR UPDATE`, [userId]));
        if (exists.length === 0) throw new SuperadminUsersDirectoryNotFoundException(userId);
        const rows = unwrapSecurityRows<{ id: string }>(await tx.query(`UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE id = $1::uuid AND user_id = $2::uuid AND deleted_at IS NULL AND revoked_at IS NULL RETURNING id::text AS id`, [sessionId, userId]));
        await appendSecurityAuditAndOutboxTx(tx, {
          actor, operation: 'SECURITY_SESSION_REVOKED', eventType: SUPERADMIN_USERS_DIRECTORY_EVENTS.SESSION_REVOKED,
          resourceType: 'USER_SESSION', resourceId: sessionId, aggregateId: userId,
          payload: { userId, sessionId, revokedCount: rows.length, actorId: actor.actorId },
        });
        return rows.length;
      });
      await this.authContext?.invalidateSession(userId, sessionId);
      return { userId, sessionId, revokedCount };
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.SESSION_REVOKE_FAILED'); }
  }

  async revokeAllSessionsAsync(userId: string, actor: UsersDirectoryActorContext) {
    const ds = this.assertReady();
    try {
      const revokedCount = await ds.transaction(async (tx) => {
        const exists = unwrapSecurityRows<{ id: string }>(await tx.query(`SELECT id::text AS id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL FOR UPDATE`, [userId]));
        if (exists.length === 0) throw new SuperadminUsersDirectoryNotFoundException(userId);
        const rows = unwrapSecurityRows<{ id: string }>(await tx.query(`UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL RETURNING id::text AS id`, [userId]));
        await appendSecurityAuditAndOutboxTx(tx, {
          actor, operation: 'SECURITY_ALL_SESSIONS_REVOKED', eventType: SUPERADMIN_USERS_DIRECTORY_EVENTS.ALL_SESSIONS_REVOKED,
          resourceType: 'USER_SECURITY_ACCOUNT', resourceId: userId, aggregateId: userId,
          payload: { userId, revokedCount: rows.length, actorId: actor.actorId },
        });
        return rows.length;
      });
      await this.authContext?.invalidateUser(userId);
      return { userId, revokedCount };
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.SESSION_REVOKE_ALL_FAILED'); }
  }
}
