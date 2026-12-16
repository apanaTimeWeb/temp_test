// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin login security policy and locked accounts.
// FLOW: SuperadminSecurityLoginSecurityService -> SuperadminSecurityLoginSecurityReadRepository -> PostgreSQL (superadmin_security_login_policy_records, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import {
  SuperadminSecurityLoginSecurityInternalException,
  SuperadminSecurityLoginSecurityNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-exceptions/superadmin-security-login-security-exceptions.js';

export interface SuperadminSecurityLoginPolicyRecord {
  readonly maxFailed: number;
  readonly lockDuration: number;
  readonly sessionTimeout: number;
  readonly forceLogout: boolean;
  readonly progressiveDelay: boolean;
  readonly ipAutoQuarantine: boolean;
  readonly captchaTrigger: boolean;
  readonly singleConcurrentSession: boolean;
  readonly inviteExpiryHours: 24 | 48 | 72;
  readonly resetTokenExpiryMins: number;
  readonly suspiciousTravelAlert: boolean;
  readonly updatedAt: string;
}

export interface LockedAccountRecord {
  readonly id: string;
  readonly email: string;
  readonly role: string;
  readonly failedCount: number;
  readonly lockedAt: string;
  readonly ip: string;
  readonly reason: string;
  readonly recoverySentAt?: string;
}

export interface LockedAccountsPaginationMeta {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

export interface LoginSecurityAuditMeta {
  readonly actorId: string;
  readonly roleId: string;
  readonly requestId: string;
  readonly ipAddress: string;
}

const DEFAULT_POLICY_KEY = 'default';
const LOCKED_PREFIX = 'locked:';

const LOGIN_POLICY_SELECT_COLUMNS =
  'max_failed, lock_duration, session_timeout, force_logout, progressive_delay, ip_auto_quarantine, captcha_trigger, single_concurrent_session, invite_expiry_hours, reset_token_expiry_mins, suspicious_travel_alert, updated_at';

const LOCKED_ACCOUNT_SELECT_COLUMNS =
  'policy_key, account_id, email, role, failed_count, locked_at, ip, reason, recovery_sent_at';

interface LoginPolicyRow {
  readonly max_failed: number;
  readonly lock_duration: number;
  readonly session_timeout: number;
  readonly force_logout: boolean;
  readonly progressive_delay: boolean;
  readonly ip_auto_quarantine: boolean;
  readonly captcha_trigger: boolean;
  readonly single_concurrent_session: boolean;
  readonly invite_expiry_hours: number;
  readonly reset_token_expiry_mins: number;
  readonly suspicious_travel_alert: boolean;
  readonly updated_at: Date | string;
}

interface LockedAccountRow {
  readonly policy_key: string;
  readonly account_id: string | null;
  readonly email: string | null;
  readonly role: string | null;
  readonly failed_count: number;
  readonly locked_at: string | null;
  readonly ip: string | null;
  readonly reason: string | null;
  readonly recovery_sent_at: string | null;
}

function mapLoginPolicyRow(row: LoginPolicyRow): Partial<SuperadminSecurityLoginPolicyRecord> {
  return {
    maxFailed: Number(row.max_failed ?? 5),
    lockDuration: Number(row.lock_duration ?? 15),
    sessionTimeout: Number(row.session_timeout ?? 30),
    forceLogout: Boolean(row.force_logout),
    progressiveDelay: Boolean(row.progressive_delay),
    ipAutoQuarantine: Boolean(row.ip_auto_quarantine),
    captchaTrigger: Boolean(row.captcha_trigger),
    singleConcurrentSession: Boolean(row.single_concurrent_session),
    inviteExpiryHours: (Number(row.invite_expiry_hours) === 24 || Number(row.invite_expiry_hours) === 72
      ? Number(row.invite_expiry_hours)
      : 48) as 24 | 48 | 72,
    resetTokenExpiryMins: Number(row.reset_token_expiry_mins ?? 30),
    suspiciousTravelAlert: Boolean(row.suspicious_travel_alert),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

function mapLockedAccountRow(row: LockedAccountRow): LockedAccountRecord {
  return {
    id: row.account_id || row.policy_key.slice(LOCKED_PREFIX.length),
    email: row.email ?? '',
    role: row.role ?? '',
    failedCount: Number(row.failed_count ?? 0),
    lockedAt: row.locked_at ?? '',
    ip: row.ip ?? '',
    reason: row.reason ?? '',
    ...(row.recovery_sent_at != null ? { recoverySentAt: row.recovery_sent_at } : {}),
  };
}
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeAuditMeta(meta: LoginSecurityAuditMeta): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = meta.ipAddress?.trim() || '';
  const ipAddress =
    ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

@Injectable()
export class SuperadminSecurityLoginSecurityReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminSecurityLoginSecurityInternalException(
      'SECURITY.LOGIN.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for login security policy.',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  private async resolveAuditableActorId(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    actorId: string,
  ): Promise<string | null> {
    if (!UUID_REGEX.test(actorId)) return null;
    const rows = (await tx.query(
      `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<Record<string, unknown>>;
    return rows.length > 0 ? actorId : null;
  }

  private async appendAuditAndOutbox(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    operation: string,
    resourceType: string,
    resourceId: string,
    meta: LoginSecurityAuditMeta,
    newValue: Record<string, unknown>,
  ): Promise<void> {
    const auditableActorId = await this.resolveAuditableActorId(tx, meta.actorId);
    const auditMeta = normalizeAuditMeta(meta);

    await tx.query(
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
        auditMeta.actorRole,
        operation,
        resourceType,
        resourceId,
        auditMeta.requestId,
        JSON.stringify(newValue),
        auditMeta.ipAddress,
      ],
    );

    const outboxAggregateId = UUID_REGEX.test(resourceId)
      ? resourceId
      : auditableActorId ?? randomUUID();

    await tx.query(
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
        `superadmin.security.login_security.${operation.toLowerCase()}`,
        outboxAggregateId,
        JSON.stringify({ resourceId, actorId: meta.actorId, ...newValue }),
      ],
    );
  }

  /**
   * @description Reads the persisted login security policy from PostgreSQL.
   */
  async getPolicyAsync(): Promise<Partial<SuperadminSecurityLoginPolicyRecord> | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${LOGIN_POLICY_SELECT_COLUMNS} FROM public.superadmin_security_login_policy_records
         WHERE policy_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [DEFAULT_POLICY_KEY],
      )) as LoginPolicyRow[];
      return rows[0] ? mapLoginPolicyRow(rows[0]) : null;
    } catch (err) {
      if (err instanceof SuperadminSecurityLoginSecurityInternalException) throw err;
      throw new SuperadminSecurityLoginSecurityInternalException(
        'SECURITY.LOGIN.QUERY_FAILED',
        'Failed to query login security policy from PostgreSQL.',
      );
    }
  }

  /**
   * @description Upserts the login security policy in PostgreSQL with atomic audit & outbox entries.
   */
  async savePolicyAsync(
    policy: SuperadminSecurityLoginPolicyRecord,
    auditMeta?: LoginSecurityAuditMeta,
  ): Promise<SuperadminSecurityLoginPolicyRecord> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_security_login_policy_records (
             policy_key, max_failed, lock_duration, session_timeout, force_logout,
             progressive_delay, ip_auto_quarantine, captcha_trigger, single_concurrent_session,
             invite_expiry_hours, reset_token_expiry_mins, suspicious_travel_alert,
             updated_at, deleted_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NULL)
           ON CONFLICT (policy_key) DO UPDATE SET
             max_failed = EXCLUDED.max_failed,
             lock_duration = EXCLUDED.lock_duration,
             session_timeout = EXCLUDED.session_timeout,
             force_logout = EXCLUDED.force_logout,
             progressive_delay = EXCLUDED.progressive_delay,
             ip_auto_quarantine = EXCLUDED.ip_auto_quarantine,
             captcha_trigger = EXCLUDED.captcha_trigger,
             single_concurrent_session = EXCLUDED.single_concurrent_session,
             invite_expiry_hours = EXCLUDED.invite_expiry_hours,
             reset_token_expiry_mins = EXCLUDED.reset_token_expiry_mins,
             suspicious_travel_alert = EXCLUDED.suspicious_travel_alert,
             updated_at = NOW(),
             deleted_at = NULL`,
          [
            DEFAULT_POLICY_KEY,
            Number(policy.maxFailed),
            Number(policy.lockDuration),
            Number(policy.sessionTimeout),
            Boolean(policy.forceLogout),
            Boolean(policy.progressiveDelay),
            Boolean(policy.ipAutoQuarantine),
            Boolean(policy.captchaTrigger),
            Boolean(policy.singleConcurrentSession),
            Number(policy.inviteExpiryHours),
            Number(policy.resetTokenExpiryMins),
            Boolean(policy.suspiciousTravelAlert),
          ],
        );
        if (auditMeta) {
          await this.appendAuditAndOutbox(
            tx,
            'LOGIN_SECURITY_POLICY_UPDATED',
            'LOGIN_SECURITY_POLICY',
            DEFAULT_POLICY_KEY,
            auditMeta,
            {
              maxFailed: policy.maxFailed,
              lockDuration: policy.lockDuration,
              sessionTimeout: policy.sessionTimeout,
              forceLogout: policy.forceLogout,
              progressiveDelay: policy.progressiveDelay,
              ipAutoQuarantine: policy.ipAutoQuarantine,
              captchaTrigger: policy.captchaTrigger,
              singleConcurrentSession: policy.singleConcurrentSession,
              inviteExpiryHours: policy.inviteExpiryHours,
              resetTokenExpiryMins: policy.resetTokenExpiryMins,
              suspiciousTravelAlert: policy.suspiciousTravelAlert,
            },
          );
        }
      });
      return policy;
    } catch (err) {
      if (err instanceof SuperadminSecurityLoginSecurityInternalException) throw err;
      throw new SuperadminSecurityLoginSecurityInternalException(
        'SECURITY.LOGIN.PERSIST_FAILED',
        'Failed to persist login security policy in PostgreSQL.',
      );
    }
  }

  /**
   * @description Lists paginated currently locked accounts stored in PostgreSQL.
   */
  async findLockedAccountsAsync(
    page: number,
    limit: number,
  ): Promise<{ items: LockedAccountRecord[]; meta: LockedAccountsPaginationMeta }> {
    const ds = this.assertReadableSource();
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const offset = (safePage - 1) * safeLimit;

    try {
      const countRows = (await ds.query(
        `SELECT COUNT(*)::int AS total
         FROM public.superadmin_security_login_policy_records
         WHERE policy_key LIKE $1 AND deleted_at IS NULL`,
        [`${LOCKED_PREFIX}%`],
      )) as Array<{ total: number }>;

      const total = Number(countRows[0]?.total ?? 0);
      const totalPages = Math.max(1, Math.ceil(total / safeLimit));
      const rows = (await ds.query(
        `SELECT ${LOCKED_ACCOUNT_SELECT_COLUMNS}
         FROM public.superadmin_security_login_policy_records
         WHERE policy_key LIKE $1 AND deleted_at IS NULL
         ORDER BY updated_at DESC, policy_key DESC
         LIMIT $2 OFFSET $3`,
        [`${LOCKED_PREFIX}%`, safeLimit, offset],
      )) as LockedAccountRow[];

      const items: LockedAccountRecord[] = rows.map((row) => mapLockedAccountRow(row));

      return {
        items,
        meta: {
          total,
          page: safePage,
          limit: safeLimit,
          totalPages,
          hasNextPage: safePage < totalPages,
          hasPrevPage: safePage > 1,
        },
      };
    } catch (err) {
      if (err instanceof SuperadminSecurityLoginSecurityInternalException) throw err;
      throw new SuperadminSecurityLoginSecurityInternalException(
        'SECURITY.LOGIN.LOCKED_ACCOUNTS_QUERY_FAILED',
        'Failed to query locked accounts from PostgreSQL.',
      );
    }
  }

  /**
   * @description Unlocks a locked account in PostgreSQL with atomic audit & outbox entries.
   */
  async unlockLockedAccountAsync(
    id: string,
    auditMeta: LoginSecurityAuditMeta,
  ): Promise<{ unlocked: true; id: string }> {
    const ds = this.assertReadableSource();
    const policyKey = `${LOCKED_PREFIX}${id.trim()}`;
    try {
      return await ds.transaction(async (tx) => {
        const rows = (await tx.query(
          `UPDATE public.superadmin_security_login_policy_records
           SET deleted_at = NOW(), updated_at = NOW()
           WHERE policy_key = $1 AND deleted_at IS NULL
           RETURNING policy_key, email`,
          [policyKey],
        )) as Array<{ policy_key: string; email?: string | null }>;

        if (rows.length === 0) {
          throw new SuperadminSecurityLoginSecurityNotFoundException(
            'SECURITY.LOGIN.LOCKED_ACCOUNT_NOT_FOUND',
            `Locked account ${id} was not found.`,
          );
        }

        await this.appendAuditAndOutbox(
          tx,
          'LOGIN_ACCOUNT_UNLOCKED',
          'LOCKED_ACCOUNT',
          id,
          auditMeta,
          { unlocked: true, email: rows[0].email ?? '' },
        );

        return { unlocked: true as const, id };
      });
    } catch (err) {
      if (
        err instanceof SuperadminSecurityLoginSecurityNotFoundException ||
        err instanceof SuperadminSecurityLoginSecurityInternalException
      ) {
        throw err;
      }
      throw new SuperadminSecurityLoginSecurityInternalException(
        'SECURITY.LOGIN.UNLOCK_FAILED',
        'Failed to unlock account in PostgreSQL.',
      );
    }
  }

  /**
   * @description Records recovery link dispatch on a locked account with atomic audit & outbox entries.
   */
  async markRecoveryLinkSentAsync(
    id: string,
    auditMeta: LoginSecurityAuditMeta,
  ): Promise<{ sent: true; id: string; recoverySentAt: string }> {
    const ds = this.assertReadableSource();
    const policyKey = `${LOCKED_PREFIX}${id.trim()}`;
    const recoverySentAt = new Date().toISOString();
    try {
      return await ds.transaction(async (tx) => {
        const rows = (await tx.query(
          `UPDATE public.superadmin_security_login_policy_records
           SET recovery_sent_at = $2,
               updated_at = NOW()
           WHERE policy_key = $1 AND deleted_at IS NULL
           RETURNING policy_key, email`,
          [policyKey, recoverySentAt],
        )) as Array<{ policy_key: string; email?: string | null }>;

        if (rows.length === 0) {
          throw new SuperadminSecurityLoginSecurityNotFoundException(
            'SECURITY.LOGIN.LOCKED_ACCOUNT_NOT_FOUND',
            `Locked account ${id} was not found.`,
          );
        }

        await this.appendAuditAndOutbox(
          tx,
          'LOGIN_RECOVERY_LINK_DISPATCHED',
          'LOCKED_ACCOUNT',
          id,
          auditMeta,
          { recoverySentAt, email: rows[0].email ?? '' },
        );

        return { sent: true as const, id, recoverySentAt };
      });
    } catch (err) {
      if (
        err instanceof SuperadminSecurityLoginSecurityNotFoundException ||
        err instanceof SuperadminSecurityLoginSecurityInternalException
      ) {
        throw err;
      }
      throw new SuperadminSecurityLoginSecurityInternalException(
        'SECURITY.LOGIN.RECOVERY_DISPATCH_FAILED',
        'Failed to record recovery link dispatch in PostgreSQL.',
      );
    }
  }
}
