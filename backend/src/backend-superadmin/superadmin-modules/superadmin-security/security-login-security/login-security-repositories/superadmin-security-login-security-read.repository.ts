// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin login security policy and locked accounts.
// FLOW: SuperadminSecurityLoginSecurityService -> SuperadminSecurityLoginSecurityReadRepository -> PostgreSQL (superadmin_security_login_policy_records, audit_logs, outbox_events)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SUPERADMIN_SECURITY_LOGIN_SECURITY_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-constants/superadmin-security-login-security-constants.js';
import { SUPERADMIN_SECURITY_LOGIN_SECURITY_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-constants/superadmin-security-login-security-events.constants.js';
import {
  SuperadminSecurityLoginSecurityInternalException,
  SuperadminSecurityLoginSecurityNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-exceptions/superadmin-security-login-security-exceptions.js';
import {
  LOCKED_ACCOUNT_SELECT_COLUMNS,
  LOGIN_POLICY_SELECT_COLUMNS,
  appendLoginSecurityAuditAndOutbox,
  mapLockedAccountRow,
  mapLoginPolicyRow,
  mapLoginSecurityPgError,
  type LockedAccountRow,
  type LoginPolicyRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-repositories/superadmin-security-login-security-helpers.js';

import type {
  LockedAccountRecord,
  LockedAccountsPaginationMeta,
  LoginSecurityAuditMeta,
  SuperadminSecurityLoginPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-types/superadmin-security-login-security-types.js';

export type { LockedAccountRecord, LockedAccountsPaginationMeta, LoginSecurityAuditMeta, SuperadminSecurityLoginPolicyRecord };

const { DEFAULT_POLICY_KEY, LOCKED_PREFIX, MAX_LIMIT, ERROR_CODES } = SUPERADMIN_SECURITY_LOGIN_SECURITY_CONSTANTS;

@Injectable()
export class SuperadminSecurityLoginSecurityReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminSecurityLoginSecurityInternalException(
      ERROR_CODES.DATASOURCE_UNAVAILABLE,
      'Authoritative PostgreSQL DataSource is not initialized for login security policy.',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  /** Reads the persisted login security policy from PostgreSQL. */
  async getPolicyAsync(): Promise<Partial<SuperadminSecurityLoginPolicyRecord> | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${LOGIN_POLICY_SELECT_COLUMNS} FROM public.superadmin_security_login_policy_records WHERE policy_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [DEFAULT_POLICY_KEY],
      )) as LoginPolicyRow[];
      return rows[0] ? mapLoginPolicyRow(rows[0]) : null;
    } catch (err) {
      throw mapLoginSecurityPgError(err, ERROR_CODES.QUERY_FAILED, 'Failed to query login security policy from PostgreSQL.');
    }
  }

  /** Upserts the login security policy with atomic audit & outbox entries. */
  async savePolicyAsync(
    policy: SuperadminSecurityLoginPolicyRecord,
    auditMeta?: LoginSecurityAuditMeta,
  ): Promise<SuperadminSecurityLoginPolicyRecord> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_security_login_policy_records (policy_key, max_failed, lock_duration, session_timeout, force_logout, progressive_delay, ip_auto_quarantine, captcha_trigger, single_concurrent_session, invite_expiry_hours, reset_token_expiry_mins, suspicious_travel_alert, updated_at, deleted_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NULL)
           ON CONFLICT (policy_key) DO UPDATE SET max_failed = EXCLUDED.max_failed, lock_duration = EXCLUDED.lock_duration, session_timeout = EXCLUDED.session_timeout, force_logout = EXCLUDED.force_logout, progressive_delay = EXCLUDED.progressive_delay, ip_auto_quarantine = EXCLUDED.ip_auto_quarantine, captcha_trigger = EXCLUDED.captcha_trigger, single_concurrent_session = EXCLUDED.single_concurrent_session, invite_expiry_hours = EXCLUDED.invite_expiry_hours, reset_token_expiry_mins = EXCLUDED.reset_token_expiry_mins, suspicious_travel_alert = EXCLUDED.suspicious_travel_alert, updated_at = NOW(), deleted_at = NULL`,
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
          await appendLoginSecurityAuditAndOutbox(
            tx,
            SUPERADMIN_SECURITY_LOGIN_SECURITY_EVENTS.POLICY_UPDATED,
            'LOGIN_SECURITY_POLICY',
            DEFAULT_POLICY_KEY,
            auditMeta,
            { ...policy },
          );
        }
      });
      return policy;
    } catch (err) {
      throw mapLoginSecurityPgError(err, ERROR_CODES.PERSIST_FAILED, 'Failed to persist login security policy in PostgreSQL.');
    }
  }

  /** Lists paginated currently locked accounts stored in PostgreSQL. */
  async findLockedAccountsAsync(
    page: number,
    limit: number,
  ): Promise<{ items: LockedAccountRecord[]; meta: LockedAccountsPaginationMeta }> {
    const ds = this.assertReadableSource();
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(MAX_LIMIT, Math.max(1, limit));
    const offset = (safePage - 1) * safeLimit;
    try {
      const [countRows, rows] = await Promise.all([
        ds.query(
          `SELECT COUNT(*)::int AS total FROM public.superadmin_security_login_policy_records WHERE policy_key LIKE $1 AND deleted_at IS NULL`,
          [`${LOCKED_PREFIX}%`],
        ) as Promise<Array<{ total: number }>>,
        ds.query(
          `SELECT ${LOCKED_ACCOUNT_SELECT_COLUMNS} FROM public.superadmin_security_login_policy_records WHERE policy_key LIKE $1 AND deleted_at IS NULL ORDER BY updated_at DESC, policy_key DESC LIMIT $2 OFFSET $3`,
          [`${LOCKED_PREFIX}%`, safeLimit, offset],
        ) as Promise<LockedAccountRow[]>,
      ]);
      const total = Number(countRows[0]?.total ?? 0);
      const totalPages = Math.max(1, Math.ceil(total / safeLimit));
      return {
        items: rows.map((row) => mapLockedAccountRow(row)),
        meta: { total, page: safePage, limit: safeLimit, totalPages, hasNextPage: safePage < totalPages, hasPrevPage: safePage > 1 },
      };
    } catch (err) {
      throw mapLoginSecurityPgError(err, ERROR_CODES.LOCKED_ACCOUNTS_QUERY_FAILED, 'Failed to query locked accounts from PostgreSQL.');
    }
  }

  /** Unlocks a locked account in PostgreSQL with atomic audit & outbox entries. */
  async unlockLockedAccountAsync(id: string, auditMeta: LoginSecurityAuditMeta): Promise<{ unlocked: true; id: string }> {
    const ds = this.assertReadableSource();
    const policyKey = `${LOCKED_PREFIX}${id.trim()}`;
    try {
      return await ds.transaction(async (tx) => {
        const raw = await tx.query(
          `UPDATE public.superadmin_security_login_policy_records SET deleted_at = NOW(), updated_at = NOW() WHERE policy_key = $1 AND deleted_at IS NULL RETURNING policy_key, email`,
          [policyKey],
        );
        const rows = (Array.isArray(raw) && Array.isArray(raw[0]) ? raw[0] : raw) as Array<{ policy_key: string; email?: string | null }>;
        if (rows.length === 0) {
          const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id.trim());
          if (!isUuid) {
            throw new SuperadminSecurityLoginSecurityNotFoundException(
              ERROR_CODES.LOCKED_ACCOUNT_NOT_FOUND,
              `Locked account ${id} was not found.`,
            );
          }
          const userRaw = await tx.query(
            `UPDATE public.users SET status = 'ACTIVE', revision = revision + 1, updated_at = NOW()
              WHERE id = $1::uuid AND deleted_at IS NULL
              RETURNING id::text AS id, email`,
            [id.trim()],
          );
          const userRows = (Array.isArray(userRaw) && Array.isArray(userRaw[0]) ? userRaw[0] : userRaw) as Array<{ id: string; email?: string | null }>;
          if (userRows.length === 0) {
            throw new SuperadminSecurityLoginSecurityNotFoundException(
              ERROR_CODES.LOCKED_ACCOUNT_NOT_FOUND,
              `Locked account ${id} was not found.`,
            );
          }
          await tx.query(
            `UPDATE public.user_login_attempts SET status = 'RESET' WHERE status = 'FAILED' AND user_id = $1::uuid`,
            [id.trim()],
          );
          await appendLoginSecurityAuditAndOutbox(tx, SUPERADMIN_SECURITY_LOGIN_SECURITY_EVENTS.ACCOUNT_UNLOCKED, 'LOCKED_ACCOUNT', id, auditMeta, { unlocked: true, email: userRows[0].email ?? '' });
          return { unlocked: true as const, id };
        }
        const unlockEmail = String(rows[0].email ?? '').trim().toLowerCase();
        // SEC-05: Also unlock real public.users row & clear active lockout attempts so Unlock actually restores sign-in.
        if (unlockEmail) {
          await tx.query(
            `UPDATE public.users SET status = 'ACTIVE', revision = revision + 1, updated_at = NOW()
              WHERE LOWER(BTRIM(email)) = $1 AND UPPER(status) = 'LOCKED' AND deleted_at IS NULL`,
            [unlockEmail],
          );
          await tx.query(
            `UPDATE public.user_login_attempts SET status = 'RESET'
              WHERE status = 'FAILED' AND user_id IN (SELECT id FROM public.users WHERE LOWER(BTRIM(email)) = $1 AND deleted_at IS NULL)`,
            [unlockEmail],
          );
        }
        await appendLoginSecurityAuditAndOutbox(tx, SUPERADMIN_SECURITY_LOGIN_SECURITY_EVENTS.ACCOUNT_UNLOCKED, 'LOCKED_ACCOUNT', id, auditMeta, { unlocked: true, email: rows[0].email ?? '' });
        return { unlocked: true as const, id };
      });
    } catch (err) {
      throw mapLoginSecurityPgError(err, ERROR_CODES.UNLOCK_FAILED, 'Failed to unlock account in PostgreSQL.');
    }
  }

  /** Records recovery link dispatch on a locked account with atomic audit & outbox entries. */
  async markRecoveryLinkSentAsync(
    id: string,
    auditMeta: LoginSecurityAuditMeta,
  ): Promise<{ sent: true; id: string; recoverySentAt: string }> {
    const ds = this.assertReadableSource();
    const policyKey = `${LOCKED_PREFIX}${id.trim()}`;
    const recoverySentAt = new Date().toISOString();
    try {
      return await ds.transaction(async (tx) => {
        const raw = await tx.query(
          `UPDATE public.superadmin_security_login_policy_records SET recovery_sent_at = $2, updated_at = NOW() WHERE policy_key = $1 AND deleted_at IS NULL RETURNING policy_key, email`,
          [policyKey, recoverySentAt],
        );
        const rows = (Array.isArray(raw) && Array.isArray(raw[0]) ? raw[0] : raw) as Array<{ policy_key: string; email?: string | null }>;
        if (rows.length === 0) {
          throw new SuperadminSecurityLoginSecurityNotFoundException(
            ERROR_CODES.LOCKED_ACCOUNT_NOT_FOUND,
            `Locked account ${id} was not found.`,
          );
        }
        await appendLoginSecurityAuditAndOutbox(tx, SUPERADMIN_SECURITY_LOGIN_SECURITY_EVENTS.RECOVERY_DISPATCHED, 'LOCKED_ACCOUNT', id, auditMeta, { recoverySentAt, email: rows[0].email ?? '' });
        return { sent: true as const, id, recoverySentAt };
      });
    } catch (err) {
      throw mapLoginSecurityPgError(err, ERROR_CODES.RECOVERY_DISPATCH_FAILED, 'Failed to record recovery link dispatch in PostgreSQL.');
    }
  }
}
