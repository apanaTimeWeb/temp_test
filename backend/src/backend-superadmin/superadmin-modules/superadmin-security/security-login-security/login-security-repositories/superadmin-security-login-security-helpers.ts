// RESPONSIBILITY: Row mappers, audit/outbox helpers, and safe PG error mapping for security-login-security.
// FLOW: SuperadminSecurityLoginSecurityReadRepository -> superadmin-security-login-security-helpers.ts

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_SECURITY_LOGIN_SECURITY_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-constants/superadmin-security-login-security-constants.js';
import {
  SuperadminSecurityLoginSecurityInternalException,
  SuperadminSecurityLoginSecurityValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-exceptions/superadmin-security-login-security-exceptions.js';

import type {
  LockedAccountRecord,
  LoginSecurityAuditMeta,
  SuperadminSecurityLoginPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-types/superadmin-security-login-security-types.js';

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const LOGIN_POLICY_SELECT_COLUMNS =
  'max_failed, lock_duration, session_timeout, force_logout, progressive_delay, ip_auto_quarantine, captcha_trigger, single_concurrent_session, invite_expiry_hours, reset_token_expiry_mins, suspicious_travel_alert, updated_at';
export const LOCKED_ACCOUNT_SELECT_COLUMNS =
  'policy_key, account_id, email, role, failed_count, locked_at, ip, reason, recovery_sent_at';

export interface LoginPolicyRow {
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

export interface LockedAccountRow {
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

export interface TxQueryPort {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

export function mapLoginPolicyRow(row: LoginPolicyRow): Partial<SuperadminSecurityLoginPolicyRecord> {
  const rawInvite = Number(row.invite_expiry_hours);
  const inviteExpiryHours: 24 | 48 | 72 = rawInvite === 48 || rawInvite === 72 ? rawInvite : 24;
  return {
    maxFailed: Number(row.max_failed ?? 5),
    lockDuration: Number(row.lock_duration ?? 15),
    sessionTimeout: Number(row.session_timeout ?? 60),
    forceLogout: Boolean(row.force_logout),
    progressiveDelay: Boolean(row.progressive_delay),
    ipAutoQuarantine: Boolean(row.ip_auto_quarantine),
    captchaTrigger: Boolean(row.captcha_trigger),
    singleConcurrentSession: Boolean(row.single_concurrent_session),
    inviteExpiryHours,
    resetTokenExpiryMins: Number(row.reset_token_expiry_mins ?? 15),
    suspiciousTravelAlert: Boolean(row.suspicious_travel_alert),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

export function mapLockedAccountRow(row: LockedAccountRow): LockedAccountRecord {
  const prefixLen = SUPERADMIN_SECURITY_LOGIN_SECURITY_CONSTANTS.LOCKED_PREFIX.length;
  return {
    id: row.account_id || row.policy_key.slice(prefixLen),
    email: row.email ?? '',
    role: row.role ?? '',
    failedCount: Number(row.failed_count ?? 0),
    lockedAt: row.locked_at ?? '',
    ip: row.ip ?? '',
    reason: row.reason ?? '',
    ...(row.recovery_sent_at != null ? { recoverySentAt: row.recovery_sent_at } : {}),
  };
}

export function normalizeAuditMeta(meta: LoginSecurityAuditMeta): {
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

export function mapLoginSecurityPgError(
  err: unknown,
  fallbackCode: string,
  fallbackMessage: string,
): HttpException {
  if (err instanceof HttpException) return err;
  const rawObj = err && typeof err === 'object' ? (err as { code?: unknown; driverError?: { code?: unknown } }) : null;
  const pgCode =
    rawObj?.code !== undefined
      ? String(rawObj.code)
      : rawObj?.driverError?.code !== undefined
        ? String(rawObj.driverError.code)
        : '';
  if (pgCode === '23505') {
    return new HttpException(
      {
        errorCode: SUPERADMIN_SECURITY_LOGIN_SECURITY_CONSTANTS.ERROR_CODES.CONFLICT,
        message: 'Login security record conflict detected.',
        statusCode: HttpStatus.CONFLICT,
        messageKey: 'errors.conflict',
      },
      HttpStatus.CONFLICT,
    );
  }
  if (pgCode === '22P02' || pgCode === '23503' || pgCode === '23514') {
    return new SuperadminSecurityLoginSecurityValidationException(
      SUPERADMIN_SECURITY_LOGIN_SECURITY_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
      'Invalid login security data parameter.',
      'errors.validationFailed',
    );
  }
  return new SuperadminSecurityLoginSecurityInternalException(fallbackCode, fallbackMessage);
}

async function resolveAuditableActorId(tx: TxQueryPort, actorId: string): Promise<string | null> {
  if (!UUID_REGEX.test(actorId)) return null;
  const rows = (await tx.query(
    `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [actorId],
  )) as Array<Record<string, unknown>>;
  return rows.length > 0 ? actorId : null;
}

export async function appendLoginSecurityAuditAndOutbox(
  tx: TxQueryPort,
  eventType: string,
  resourceType: string,
  resourceId: string,
  meta: LoginSecurityAuditMeta,
  newValue: Record<string, unknown>,
): Promise<void> {
  const auditableActorId = await resolveAuditableActorId(tx, meta.actorId);
  const auditMeta = normalizeAuditMeta(meta);

  await tx.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, new_value, ip_address
     ) VALUES (
       $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
       $5, $6::text, $7::uuid, $8::jsonb, $9::inet
     )`,
    [
      randomUUID(),
      auditableActorId,
      auditMeta.actorRole,
      eventType,
      resourceType,
      resourceId,
      auditMeta.requestId,
      JSON.stringify(newValue),
      auditMeta.ipAddress,
    ],
  );

  const outboxAggregateId = UUID_REGEX.test(resourceId) ? resourceId : (auditableActorId ?? randomUUID());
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
      eventType,
      outboxAggregateId,
      JSON.stringify({ resourceId, actorId: meta.actorId, ...newValue }),
    ],
  );
}
