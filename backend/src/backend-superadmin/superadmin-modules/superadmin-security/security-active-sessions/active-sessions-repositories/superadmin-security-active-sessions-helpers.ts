// RESPONSIBILITY: Row mappers, audit/outbox helpers, and safe PG error mapping for security-active-sessions.
// FLOW: SuperadminSecurityActiveSessionsReadRepository -> superadmin-security-active-sessions-helpers.ts

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import { HttpException, HttpStatus } from '@nestjs/common';

import {
  SuperadminSecurityActiveSessionsInternalException,
  SuperadminSecurityActiveSessionsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-exceptions/superadmin-security-active-sessions-exceptions.js';
import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-constants/superadmin-security-active-sessions-constants.js';

import type {
  ActiveSessionAuditMeta,
  ActiveSessionRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-types/superadmin-security-active-sessions-record.types.js';

import {
  ACTIVE_SESSION_FROM_SQL,
  ACTIVE_SESSION_PREDICATE_SQL,
  ACTIVE_SESSION_SELECT_COLUMNS,
  SUPERADMIN_SCOPE_SQL,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-repositories/superadmin-security-active-sessions-sql.js';

export {
  ACTIVE_SESSION_FROM_SQL,
  ACTIVE_SESSION_PREDICATE_SQL,
  ACTIVE_SESSION_SELECT_COLUMNS,
  SUPERADMIN_SCOPE_SQL,
};

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface ActiveSessionRow {
  readonly session_id: string;
  readonly actor_id: string;
  readonly ip_address: string;
  readonly user_agent: string;
  readonly status: ActiveSessionRecord['status'];
  readonly created_at: Date | string;
  readonly location: string | null;
  readonly role: string | null;
  readonly user_label: string | null;
}

export interface TxQueryPort {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

export function mapActiveSessionRow(row: ActiveSessionRow): ActiveSessionRecord {
  return {
    sessionId: row.session_id,
    actorId: row.actor_id,
    ipAddress: row.ip_address,
    userAgent: row.user_agent,
    status: row.status,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    ...(row.location != null ? { location: row.location } : {}),
    ...(row.role != null ? { role: row.role } : {}),
    ...(row.user_label != null ? { user: row.user_label } : {}),
  };
}

export function normalizeAuditMeta(meta: ActiveSessionAuditMeta): {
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

export function mapActiveSessionPgError(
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
        errorCode: SUPERADMIN_SECURITY_ACTIVE_SESSIONS_CONSTANTS.ERROR_CODES.CONFLICT,
        message: 'Active session conflict detected.',
        statusCode: HttpStatus.CONFLICT,
        messageKey: 'errors.conflict',
      },
      HttpStatus.CONFLICT,
    );
  }
  if (pgCode === '22P02' || pgCode === '23503' || pgCode === '23514') {
    return new SuperadminSecurityActiveSessionsValidationException(
      SUPERADMIN_SECURITY_ACTIVE_SESSIONS_CONSTANTS.ERROR_CODES.INVALID_QUERY,
      'Invalid active session data parameter.',
      'errors.validationFailed',
    );
  }
  return new SuperadminSecurityActiveSessionsInternalException(fallbackCode, fallbackMessage);
}

async function resolveAuditableActorId(tx: TxQueryPort, actorId: string): Promise<string | null> {
  if (!UUID_REGEX.test(actorId)) return null;
  const rows = (await tx.query(
    `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [actorId],
  )) as Array<Record<string, unknown>>;
  return rows.length > 0 ? actorId : null;
}

export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function buildActiveSessionWhere(query: {
  scope: 'all' | 'superadmin' | 'library_admin';
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}): { whereSql: string; params: unknown[] } {
  const whereParts: string[] = [ACTIVE_SESSION_PREDICATE_SQL];
  const params: unknown[] = [];
  if (query.scope === 'superadmin') whereParts.push(SUPERADMIN_SCOPE_SQL);
  else if (query.scope === 'library_admin') whereParts.push(`NOT ${SUPERADMIN_SCOPE_SQL}`);
  if (query.dateFrom?.trim()) {
    params.push(query.dateFrom.trim());
    whereParts.push(`us.created_at::date >= $${params.length}::date`);
  }
  if (query.dateTo?.trim()) {
    params.push(query.dateTo.trim());
    whereParts.push(`us.created_at::date <= $${params.length}::date`);
  }
  if (query.search?.trim()) {
    params.push(`%${escapeLikePattern(query.search.trim())}%`);
    const idx = params.length;
    whereParts.push(
      `(us.user_id::text ILIKE $${idx} ESCAPE '\\' OR COALESCE(u.display_name,'') ILIKE $${idx} ESCAPE '\\' OR COALESCE(u.email,'') ILIKE $${idx} ESCAPE '\\' OR COALESCE(us.ip_address::text,'') ILIKE $${idx} ESCAPE '\\' OR COALESCE(us.device,'') ILIKE $${idx} ESCAPE '\\' OR COALESCE(us.browser,'') ILIKE $${idx} ESCAPE '\\' OR COALESCE(us.location,'') ILIKE $${idx} ESCAPE '\\' OR us.id::text ILIKE $${idx} ESCAPE '\\')`,
    );
  }
  return { whereSql: whereParts.join(' AND '), params };
}

export async function appendSessionAuditAndOutbox(
  tx: TxQueryPort,
  operation: string,
  resourceId: string,
  meta: ActiveSessionAuditMeta,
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
       'ACTIVE_SESSION', $5::text, $6::uuid, $7::jsonb, $8::inet
     )`,
    [
      randomUUID(),
      auditableActorId,
      auditMeta.actorRole,
      operation,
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
      operation,
      outboxAggregateId,
      JSON.stringify({ resourceId, requestId: auditMeta.requestId, ...newValue }),
    ],
  );
}
