// RESPONSIBILITY: Fail-closed PostgreSQL repository for users-security-accounts (zero RAM Map/seed; transactional audit & outbox).
// FLOW: SuperadminUsersSecurityAccountsGovernanceService -> SuperadminUsersSecurityAccountsGovernanceRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import {
  SuperadminUsersSecurityAccountsInternalException,
  SuperadminUsersSecurityAccountsNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-exceptions/superadmin-users-security-accounts-exceptions.js';

export interface SecurityActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface LockedAccountEntry {
  readonly userId: string;
  readonly locked: boolean;
  readonly reason: string;
  readonly lockedAt: string;
}

export interface TempElevationEntry {
  readonly userId: string;
  readonly elevatedRole: string;
  readonly expiresAt: string;
  readonly justification: string;
}

export interface PasswordResetResult {
  readonly userId: string;
  readonly email: string;
  readonly dispatched: boolean;
  readonly message: string;
}

export interface MfaResetResult {
  readonly userId: string;
  readonly mfaEnabled: boolean;
  readonly mfaVerified: boolean;
}

export interface SessionRevokeResult {
  readonly userId: string;
  readonly sessionId?: string;
  readonly revokedCount: number;
}

export interface SecurityAccountsRepositoryPort {
  saveLockAsync(entry: LockedAccountEntry, actor?: SecurityActorContext): Promise<LockedAccountEntry>;
  saveElevationAsync(entry: TempElevationEntry, actor?: SecurityActorContext): Promise<TempElevationEntry>;
  getLockAsync(userId: string): Promise<LockedAccountEntry | undefined>;
  getElevationAsync(userId: string): Promise<TempElevationEntry | undefined>;
  triggerPasswordResetAsync(userId: string, actor: SecurityActorContext): Promise<PasswordResetResult>;
  resetMfaAsync(userId: string, actor: SecurityActorContext): Promise<MfaResetResult>;
  revokeSessionAsync(userId: string, sessionId: string, actor: SecurityActorContext): Promise<SessionRevokeResult>;
  revokeAllSessionsAsync(userId: string, actor: SecurityActorContext): Promise<SessionRevokeResult>;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeAuditMeta(actor?: SecurityActorContext): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = actor?.requestId && UUID_REGEX.test(actor.requestId) ? actor.requestId : null;
  const actorRole = actor?.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = actor?.ipAddress?.trim() || '';
  const ipAddress =
    ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%')
      ? ipCandidate
      : null;
  return { requestId, actorRole, ipAddress };
}

@Injectable()
export class SuperadminUsersSecurityAccountsGovernanceRepository implements SecurityAccountsRepositoryPort {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminUsersSecurityAccountsInternalException('USERS.SECURITY_ACCOUNTS.DATASOURCE_UNAVAILABLE');
  }

  private async resolveAuditableActorId(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    actorId?: string,
  ): Promise<string | null> {
    if (!actorId || !UUID_REGEX.test(actorId)) return null;
    const rows = (await tx.query(
      `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<Record<string, unknown>>;
    return rows.length > 0 ? actorId : null;
  }

  private async appendAuditAndOutbox(
    manager: { query(sql: string, params?: unknown[]): Promise<unknown> },
    params: {
      actor?: SecurityActorContext;
      operation: string;
      eventType: string;
      resourceType: string;
      resourceId: string;
      payload: Record<string, unknown>;
    },
  ): Promise<void> {
    const auditableActorId = await this.resolveAuditableActorId(manager, params.actor?.actorId);
    const meta = normalizeAuditMeta(params.actor);

    await manager.query(
      `INSERT INTO public.audit_logs (
         id, actor_id, actor_role, operation, occurred_at, outcome,
         resource_type, resource_id, request_id, new_value, ip_address
       ) VALUES (
         $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
         $5, $6, $7::uuid, $8::jsonb, $9::inet
       )`,
      [
        randomUUID(),
        auditableActorId,
        meta.actorRole,
        params.operation,
        params.resourceType,
        params.resourceId,
        meta.requestId,
        JSON.stringify(params.payload),
        meta.ipAddress,
      ],
    );

    const aggregateId = UUID_REGEX.test(params.resourceId)
      ? params.resourceId
      : auditableActorId ?? randomUUID();

    await manager.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload,
         schema_version, available_at, attempt_count, status
       ) VALUES (
         $1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb,
         1, CURRENT_TIMESTAMP, 0, 'PENDING'
       )`,
      [
        randomUUID(),
        randomUUID(),
        params.eventType,
        aggregateId,
        JSON.stringify(params.payload),
      ],
    );
  }

  async saveLockAsync(entry: LockedAccountEntry, actor?: SecurityActorContext): Promise<LockedAccountEntry> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (manager) => {
        await manager.query(
          `INSERT INTO public.superadmin_security_account_locks (user_id, locked, reason, locked_at, updated_at)
           VALUES ($1, $2, $3, $4::timestamptz, NOW())
           ON CONFLICT (user_id) DO UPDATE
           SET locked = EXCLUDED.locked,
               reason = EXCLUDED.reason,
               locked_at = EXCLUDED.locked_at,
               updated_at = NOW()`,
          [entry.userId, entry.locked, entry.reason, entry.lockedAt],
        );

        if (UUID_REGEX.test(entry.userId)) {
          await manager.query(
            `UPDATE public.users
             SET status = $2, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
             WHERE id = $1::uuid AND deleted_at IS NULL`,
            [entry.userId, entry.locked ? 'LOCKED' : 'ACTIVE'],
          );

          if (entry.locked) {
            await manager.query(
              `UPDATE public.user_sessions
               SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
               WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL`,
              [entry.userId],
            );
          }

          await manager.query(
            `INSERT INTO public.user_login_attempts (
               id, user_id, occurred_at, ip_address, device, browser, status, failure_reason
             ) VALUES (
               $1::uuid, $2::uuid, CURRENT_TIMESTAMP, NULL, 'SuperAdmin Console', 'Security Gateway', $3, $4
             )`,
            [
              randomUUID(),
              entry.userId,
              entry.locked ? 'FAILED' : 'SUCCESS',
              entry.locked ? `Account locked by SuperAdmin: ${entry.reason}` : 'Account unlocked by SuperAdmin',
            ],
          );
        }

        await this.appendAuditAndOutbox(manager, {
          actor,
          operation: entry.locked ? 'SECURITY_ACCOUNT_LOCKED' : 'SECURITY_ACCOUNT_UNLOCKED',
          eventType: entry.locked
            ? 'superadmin.users.security_accounts.locked'
            : 'superadmin.users.security_accounts.unlocked',
          resourceType: 'USER_SECURITY_ACCOUNT',
          resourceId: entry.userId,
          payload: { ...entry, actorId: actor?.actorId ?? null },
        });
      });
      await this.authContext?.invalidateUser(entry.userId);
      return entry;
    } catch (error) {
      if (error instanceof SuperadminUsersSecurityAccountsInternalException) throw error;
      throw new SuperadminUsersSecurityAccountsInternalException(
        `USERS.SECURITY_ACCOUNTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async saveElevationAsync(entry: TempElevationEntry, actor?: SecurityActorContext): Promise<TempElevationEntry> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (manager) => {
        await manager.query(
          `INSERT INTO public.superadmin_security_account_elevations (user_id, elevated_role, expires_at, justification, updated_at)
           VALUES ($1, $2, $3::timestamptz, $4, NOW())
           ON CONFLICT (user_id) DO UPDATE
           SET elevated_role = EXCLUDED.elevated_role,
               expires_at = EXCLUDED.expires_at,
               justification = EXCLUDED.justification,
               updated_at = NOW()`,
          [entry.userId, entry.elevatedRole, entry.expiresAt, entry.justification],
        );

        await this.appendAuditAndOutbox(manager, {
          actor,
          operation: 'SECURITY_TEMP_ELEVATION_GRANTED',
          eventType: 'superadmin.users.security_accounts.temp_elevation_granted',
          resourceType: 'USER_SECURITY_ACCOUNT',
          resourceId: entry.userId,
          payload: { ...entry, actorId: actor?.actorId ?? null },
        });
      });
      await this.authContext?.invalidateUser(entry.userId);
      return entry;
    } catch (error) {
      if (error instanceof SuperadminUsersSecurityAccountsInternalException) throw error;
      throw new SuperadminUsersSecurityAccountsInternalException(
        `USERS.SECURITY_ACCOUNTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async getLockAsync(userId: string): Promise<LockedAccountEntry | undefined> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT user_id, locked, reason, locked_at
           FROM public.superadmin_security_account_locks
          WHERE user_id = $1
          LIMIT 1`,
        [userId],
      )) as Array<{ user_id: string; locked: boolean; reason: string; locked_at: Date | string }>;
      const row = rows[0];
      if (!row) return undefined;
      return {
        userId: String(row.user_id),
        locked: Boolean(row.locked),
        reason: String(row.reason ?? ''),
        lockedAt: row.locked_at instanceof Date ? row.locked_at.toISOString() : String(row.locked_at ?? ''),
      };
    } catch (error) {
      if (error instanceof SuperadminUsersSecurityAccountsInternalException) throw error;
      throw new SuperadminUsersSecurityAccountsInternalException(
        `USERS.SECURITY_ACCOUNTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async getElevationAsync(userId: string): Promise<TempElevationEntry | undefined> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT user_id, elevated_role, expires_at, justification
           FROM public.superadmin_security_account_elevations
          WHERE user_id = $1
          LIMIT 1`,
        [userId],
      )) as Array<{ user_id: string; elevated_role: string; expires_at: Date | string; justification: string }>;
      const row = rows[0];
      if (!row) return undefined;
      return {
        userId: String(row.user_id),
        elevatedRole: String(row.elevated_role ?? 'Staff'),
        expiresAt: row.expires_at instanceof Date ? row.expires_at.toISOString() : String(row.expires_at ?? ''),
        justification: String(row.justification ?? ''),
      };
    } catch (error) {
      if (error instanceof SuperadminUsersSecurityAccountsInternalException) throw error;
      throw new SuperadminUsersSecurityAccountsInternalException(
        `USERS.SECURITY_ACCOUNTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async triggerPasswordResetAsync(userId: string, actor: SecurityActorContext): Promise<PasswordResetResult> {
    const ds = this.assertReadableSource();
    try {
      return await ds.transaction(async (manager) => {
        let email = '';
        if (UUID_REGEX.test(userId)) {
          const rows = (await manager.query(
            `UPDATE public.users
             SET is_temporary_password = true, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
             WHERE id = $1::uuid AND deleted_at IS NULL
             RETURNING email`,
            [userId],
          )) as Array<{ email: string }>;
          if (rows.length === 0) {
            throw new SuperadminUsersSecurityAccountsNotFoundException(userId);
          }
          email = rows[0].email;
        }

        const message = email
          ? `Password reset invitation link dispatched to ${email}`
          : `Password reset invitation link dispatched for user ${userId}`;

        await this.appendAuditAndOutbox(manager, {
          actor,
          operation: 'SECURITY_PASSWORD_RESET_DISPATCHED',
          eventType: 'superadmin.users.security_accounts.password_reset_dispatched',
          resourceType: 'USER_SECURITY_ACCOUNT',
          resourceId: userId,
          payload: { userId, email, actorId: actor.actorId },
        });

        return { userId, email, dispatched: true, message };
      });
    } catch (error) {
      if (
        error instanceof SuperadminUsersSecurityAccountsNotFoundException ||
        error instanceof SuperadminUsersSecurityAccountsInternalException
      ) {
        throw error;
      }
      throw new SuperadminUsersSecurityAccountsInternalException(
        `USERS.SECURITY_ACCOUNTS.PASSWORD_RESET_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async resetMfaAsync(userId: string, actor: SecurityActorContext): Promise<MfaResetResult> {
    const ds = this.assertReadableSource();
    try {
      return await ds.transaction(async (manager) => {
        if (UUID_REGEX.test(userId)) {
          await manager.query(
            `UPDATE public.user_mfa_enrollments
             SET status = 'RESET', secret_ref = NULL, last_verified_at = NULL, updated_at = CURRENT_TIMESTAMP
             WHERE user_id = $1::uuid AND deleted_at IS NULL`,
            [userId],
          );
        }

        await this.appendAuditAndOutbox(manager, {
          actor,
          operation: 'SECURITY_MFA_RESET',
          eventType: 'superadmin.users.security_accounts.mfa_reset',
          resourceType: 'USER_SECURITY_ACCOUNT',
          resourceId: userId,
          payload: { userId, mfaEnabled: false, actorId: actor.actorId },
        });

        return { userId, mfaEnabled: false, mfaVerified: false };
      });
    } catch (error) {
      if (error instanceof SuperadminUsersSecurityAccountsInternalException) throw error;
      throw new SuperadminUsersSecurityAccountsInternalException(
        `USERS.SECURITY_ACCOUNTS.MFA_RESET_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async revokeSessionAsync(
    userId: string,
    sessionId: string,
    actor: SecurityActorContext,
  ): Promise<SessionRevokeResult> {
    const ds = this.assertReadableSource();
    try {
      return await ds.transaction(async (manager) => {
        let revokedCount = 0;
        if (UUID_REGEX.test(userId) && UUID_REGEX.test(sessionId)) {
          const rows = (await manager.query(
            `UPDATE public.user_sessions
             SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
             WHERE id = $1::uuid AND user_id = $2::uuid AND deleted_at IS NULL AND revoked_at IS NULL
             RETURNING id`,
            [sessionId, userId],
          )) as Array<{ id: string }>;
          revokedCount = rows.length;
        }

        await this.appendAuditAndOutbox(manager, {
          actor,
          operation: 'SECURITY_SESSION_REVOKED',
          eventType: 'superadmin.users.security_accounts.session_revoked',
          resourceType: 'USER_SESSION',
          resourceId: sessionId,
          payload: { userId, sessionId, revokedCount, actorId: actor.actorId },
        });

        await this.authContext?.invalidateSession(userId, sessionId);
        return { userId, sessionId, revokedCount };
      });
    } catch (error) {
      if (error instanceof SuperadminUsersSecurityAccountsInternalException) throw error;
      throw new SuperadminUsersSecurityAccountsInternalException(
        `USERS.SECURITY_ACCOUNTS.SESSION_REVOKE_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async revokeAllSessionsAsync(userId: string, actor: SecurityActorContext): Promise<SessionRevokeResult> {
    const ds = this.assertReadableSource();
    try {
      return await ds.transaction(async (manager) => {
        let revokedCount = 0;
        if (UUID_REGEX.test(userId)) {
          const rows = (await manager.query(
            `UPDATE public.user_sessions
             SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
             WHERE user_id = $1::uuid AND deleted_at IS NULL AND revoked_at IS NULL
             RETURNING id`,
            [userId],
          )) as Array<{ id: string }>;
          revokedCount = rows.length;
        }

        await this.appendAuditAndOutbox(manager, {
          actor,
          operation: 'SECURITY_ALL_SESSIONS_REVOKED',
          eventType: 'superadmin.users.security_accounts.all_sessions_revoked',
          resourceType: 'USER_SECURITY_ACCOUNT',
          resourceId: userId,
          payload: { userId, revokedCount, actorId: actor.actorId },
        });

        await this.authContext?.invalidateUser(userId);
        return { userId, revokedCount };
      });
    } catch (error) {
      if (error instanceof SuperadminUsersSecurityAccountsInternalException) throw error;
      throw new SuperadminUsersSecurityAccountsInternalException(
        `USERS.SECURITY_ACCOUNTS.SESSION_REVOKE_ALL_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }
}
