// RESPONSIBILITY: Row mappers, audit/outbox helpers, and safe PG error mapping for security-password-policy.
// FLOW: SuperadminSecurityPasswordPolicyReadRepository -> superadmin-security-password-policy-helpers.ts

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_SECURITY_PASSWORD_POLICY_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-constants/superadmin-security-password-policy-constants.js';
import { PASSWORD_POLICY_OPERATION_TO_EVENT } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-constants/superadmin-security-password-policy-events.constants.js';
import {
  SuperadminSecurityPasswordPolicyConflictException,
  SuperadminSecurityPasswordPolicyInternalException,
  SuperadminSecurityPasswordPolicyValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-exceptions/superadmin-security-password-policy-exceptions.js';
import type {
  PasswordHashingAlgorithm,
  PasswordPolicyAuditMeta,
  SuperadminSecurityPasswordPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-types/superadmin-security-password-policy-types.js';

export const PASSWORD_POLICY_SELECT_COLUMNS =
  'upper, symbol, length, expiry, require_numbers, require_lowercase, prevent_history_count, hashing_algorithm, updated_at';

export interface PasswordPolicyRow {
  readonly upper: boolean;
  readonly symbol: boolean;
  readonly length: number;
  readonly expiry: number;
  readonly require_numbers: boolean;
  readonly require_lowercase: boolean;
  readonly prevent_history_count: number;
  readonly hashing_algorithm: PasswordHashingAlgorithm;
  readonly updated_at: Date | string;
}

export interface SqlExecutor {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

const { DEFAULT_POLICY_KEY, DEFAULT_VALUES, UUID_REGEX } = SUPERADMIN_SECURITY_PASSWORD_POLICY_CONSTANTS;

export function mapPasswordPolicyRow(row: PasswordPolicyRow): Partial<SuperadminSecurityPasswordPolicyRecord> {
  return {
    upper: Boolean(row.upper),
    symbol: Boolean(row.symbol),
    length: Number(row.length ?? DEFAULT_VALUES.length),
    expiry: Number(row.expiry ?? DEFAULT_VALUES.expiry),
    requireNumbers: Boolean(row.require_numbers),
    requireLowercase: Boolean(row.require_lowercase),
    preventHistoryCount: Number(row.prevent_history_count ?? DEFAULT_VALUES.preventHistoryCount),
    hashingAlgorithm: row.hashing_algorithm === 'bcrypt' ? 'bcrypt' : 'Argon2id',
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

export function normalizeAuditMeta(meta: PasswordPolicyAuditMeta): {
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

async function resolveAuditableActorId(tx: SqlExecutor, actorId: string): Promise<string | null> {
  if (!UUID_REGEX.test(actorId)) return null;
  const rows = (await tx.query(
    `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [actorId],
  )) as Array<Record<string, unknown>>;
  return rows.length > 0 ? actorId : null;
}

export async function appendPasswordPolicyAuditAndOutbox(
  tx: SqlExecutor,
  operation: string,
  meta: PasswordPolicyAuditMeta,
  newValue: Record<string, unknown>,
): Promise<void> {
  const auditableActorId = await resolveAuditableActorId(tx, meta.actorId);
  const auditMeta = normalizeAuditMeta(meta);
  const eventType = PASSWORD_POLICY_OPERATION_TO_EVENT[operation] ?? 'SECURITY.PASSWORD_POLICY.UPDATED';

  await tx.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, new_value, ip_address
     ) VALUES ($1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS', 'PASSWORD_POLICY', $5::text, $6::uuid, $7::jsonb, $8::inet)`,
    [randomUUID(), auditableActorId, auditMeta.actorRole, operation, DEFAULT_POLICY_KEY, auditMeta.requestId, JSON.stringify(newValue), auditMeta.ipAddress],
  );
  const outboxAggregateId = auditableActorId ?? randomUUID();
  await tx.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
    [randomUUID(), randomUUID(), eventType, outboxAggregateId, JSON.stringify({ resourceId: DEFAULT_POLICY_KEY, actorId: meta.actorId, ...newValue })],
  );
}

export function mapPasswordPolicyPgError(err: unknown, fallbackCode: string, fallbackMessage: string): never {
  if (err instanceof HttpException) throw err;
  const code = (err as { code?: string; driverError?: { code?: string } } | null)?.code
    ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
  if (code === '23505') {
    throw new SuperadminSecurityPasswordPolicyConflictException('SECURITY.PASSWORD_POLICY.CONFLICT', 'Password policy record conflicts with an existing entry.', 'errors.conflict');
  }
  if (code === '22P02' || code === '23503' || code === '23514') {
    throw new SuperadminSecurityPasswordPolicyValidationException('SECURITY.PASSWORD_POLICY.VALIDATION_FAILED', 'Invalid password policy data rejected by database constraint.', 'errors.validation_failed');
  }
  if ((err as { status?: number } | null)?.status === HttpStatus.NOT_FOUND) throw err as Error;
  throw new SuperadminSecurityPasswordPolicyInternalException(fallbackCode, fallbackMessage, 'errors.internal_error');
}
