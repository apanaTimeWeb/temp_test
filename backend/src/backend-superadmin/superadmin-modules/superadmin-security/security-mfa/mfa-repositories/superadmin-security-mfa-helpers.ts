// RESPONSIBILITY: Row mappers, safe JSON parsing, audit/outbox writers, and PG error mapping for security-mfa.
// FLOW: SuperadminSecurityMfaReadRepository -> superadmin-security-mfa-helpers.ts

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_SECURITY_MFA_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-constants/superadmin-security-mfa-constants.js';
import { MFA_OPERATION_TO_EVENT } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-constants/superadmin-security-mfa-events.constants.js';
import {
  SuperadminSecurityMfaConflictException,
  SuperadminSecurityMfaInternalException,
  SuperadminSecurityMfaValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-exceptions/superadmin-security-mfa-exceptions.js';
import type {
  MfaAuditMeta,
  MfaEnrollmentRecord,
  MfaMethodCode,
  MfaRecoveryCodesRecord,
  SuperadminSecurityMfaPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-types/superadmin-security-mfa-types.js';

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const MFA_POLICY_SELECT_COLUMNS =
  'enabled, enforced_for_superadmin, enforced_for_library_admin, step_up_auth, allowed_methods, grace_logins, updated_at';
export const MFA_RECOVERY_SELECT_COLUMNS = 'recovery_codes, generated_at';
export const MFA_ENROLLMENT_SELECT_COLUMNS =
  'policy_key, enrollment_id, name, email, role, mfa_enabled, method, enrolled_at, last_verified, status';

export interface MfaPolicyRow {
  readonly enabled: boolean;
  readonly enforced_for_superadmin: boolean;
  readonly enforced_for_library_admin: boolean;
  readonly step_up_auth: boolean;
  readonly allowed_methods: readonly MfaMethodCode[] | string;
  readonly grace_logins: number;
  readonly updated_at: Date | string;
}

export interface MfaRecoveryRow {
  readonly recovery_codes: readonly string[] | string | null;
  readonly generated_at: string | null;
}

export interface MfaEnrollmentRow {
  readonly policy_key: string;
  readonly enrollment_id: string | null;
  readonly name: string | null;
  readonly email: string | null;
  readonly role: MfaEnrollmentRecord['role'] | null;
  readonly mfa_enabled: boolean;
  readonly method: string | null;
  readonly enrolled_at: string | null;
  readonly last_verified: string | null;
  readonly status: MfaEnrollmentRecord['status'] | null;
}

export interface SqlExecutor {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

export function parseStringArray<T extends string>(
  val: readonly T[] | string | null | undefined,
): readonly T[] {
  if (val == null) return [];
  if (typeof val === 'string') {
    try {
      const parsed: unknown = JSON.parse(val);
      return Array.isArray(parsed) ? (parsed as readonly T[]) : [];
    } catch {
      return [];
    }
  }
  return Array.isArray(val) ? val : [];
}

export function mapMfaPolicyRow(row: MfaPolicyRow): Partial<SuperadminSecurityMfaPolicyRecord> {
  return {
    enabled: Boolean(row.enabled),
    enforcedForSuperadmin: Boolean(row.enforced_for_superadmin),
    enforcedForLibraryAdmin: Boolean(row.enforced_for_library_admin),
    stepUpAuth: Boolean(row.step_up_auth),
    allowedMethods: parseStringArray<MfaMethodCode>(row.allowed_methods),
    graceLogins: Number(row.grace_logins ?? SUPERADMIN_SECURITY_MFA_CONSTANTS.DEFAULT_VALUES.graceLogins),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

export function mapMfaRecoveryRow(row: MfaRecoveryRow): MfaRecoveryCodesRecord {
  return {
    codes: parseStringArray<string>(row.recovery_codes),
    generatedAt: row.generated_at ?? new Date().toISOString(),
  };
}

export function mapMfaEnrollmentRow(row: MfaEnrollmentRow): MfaEnrollmentRecord {
  return {
    id: row.enrollment_id || row.policy_key.slice(SUPERADMIN_SECURITY_MFA_CONSTANTS.ENROLLMENT_PREFIX.length),
    name: row.name ?? '',
    email: row.email ?? '',
    role: row.role ?? 'Admin',
    mfaEnabled: Boolean(row.mfa_enabled),
    method: row.method ?? 'TOTP',
    enrolledAt: row.enrolled_at ?? '',
    lastVerified: row.last_verified ?? '',
    status: row.status ?? 'Pending_Grace',
  };
}

export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function normalizeAuditMeta(meta: MfaAuditMeta): {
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

export function buildEnrollmentWhere(query: {
  role: 'All' | 'SuperAdmin' | 'Admin';
  search?: string;
}): { whereClause: string; params: unknown[] } {
  const conditions: string[] = ['policy_key LIKE $1', 'deleted_at IS NULL'];
  const params: unknown[] = [`${SUPERADMIN_SECURITY_MFA_CONSTANTS.ENROLLMENT_PREFIX}%`];
  if (query.role !== 'All') {
    params.push(query.role);
    conditions.push(`COALESCE(role, '') = $${params.length}`);
  }
  if (query.search?.trim()) {
    params.push(`%${escapeLikePattern(query.search.trim())}%`);
    conditions.push(`(COALESCE(name, '') ILIKE $${params.length} ESCAPE '\\' OR COALESCE(email, '') ILIKE $${params.length} ESCAPE '\\')`);
  }
  return { whereClause: `WHERE ${conditions.join(' AND ')}`, params };
}

async function resolveAuditableActorId(tx: SqlExecutor, actorId: string): Promise<string | null> {
  if (!UUID_REGEX.test(actorId)) return null;
  const rows = (await tx.query(
    `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [actorId],
  )) as Array<Record<string, unknown>>;
  return rows.length > 0 ? actorId : null;
}

export async function appendMfaAuditAndOutbox(
  tx: SqlExecutor,
  operation: string,
  resourceType: string,
  resourceId: string,
  meta: MfaAuditMeta,
  newValue: Record<string, unknown>,
): Promise<void> {
  const auditableActorId = await resolveAuditableActorId(tx, meta.actorId);
  const auditMeta = normalizeAuditMeta(meta);
  const eventType = MFA_OPERATION_TO_EVENT[operation] ?? 'SECURITY.MFA.UPDATED';
  await tx.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, new_value, ip_address
     ) VALUES ($1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS', $5, $6::text, $7::uuid, $8::jsonb, $9::inet)`,
    [randomUUID(), auditableActorId, auditMeta.actorRole, operation, resourceType, resourceId, auditMeta.requestId, JSON.stringify(newValue), auditMeta.ipAddress],
  );
  const outboxAggregateId = UUID_REGEX.test(resourceId) ? resourceId : auditableActorId ?? randomUUID();
  await tx.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
    [randomUUID(), randomUUID(), eventType, outboxAggregateId, JSON.stringify({ resourceId, actorId: meta.actorId, ...newValue })],
  );
}

export function mapMfaPgError(err: unknown, fallbackCode: string, fallbackMessage: string): never {
  if (err instanceof HttpException) throw err;
  const code = (err as { code?: string; driverError?: { code?: string } } | null)?.code
    ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
  if (code === '23505') {
    throw new SuperadminSecurityMfaConflictException('SECURITY.MFA.CONFLICT', 'MFA policy record conflicts with an existing entry.', 'errors.conflict');
  }
  if (code === '22P02' || code === '23503' || code === '23514') {
    throw new SuperadminSecurityMfaValidationException('SECURITY.MFA.VALIDATION_FAILED', 'Invalid MFA policy data rejected by database constraint.', 'errors.validation_failed');
  }
  if ((err as { status?: number } | null)?.status === HttpStatus.NOT_FOUND) throw err as Error;
  throw new SuperadminSecurityMfaInternalException(fallbackCode, fallbackMessage, 'errors.internal_error');
}
