// RESPONSIBILITY: Row mappers, LIKE escaping, audit/outbox writers, and safe PG error mapping for security-threats.
// FLOW: SuperadminSecurityThreatsReadRepository -> superadmin-security-threats-helpers.ts

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_SECURITY_THREATS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-constants/superadmin-security-threats-constants.js';
import { THREATS_OPERATION_TO_EVENT } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-constants/superadmin-security-threats-events.constants.js';
import {
  SuperadminSecurityThreatsConflictException,
  SuperadminSecurityThreatsInternalException,
  SuperadminSecurityThreatsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-exceptions/superadmin-security-threats-exceptions.js';
import type {
  SecurityThreatRecord,
  SecurityThreatStatus,
  SecurityThreatsAuditMeta,
  SecurityThreatsListQuery,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-types/superadmin-security-threats-record.types.js';

export const THREAT_SELECT_COLUMNS =
  'id, severity, source_ip, description, status, detected_at, target_email, reason, mitigated_at, mitigated_by, updated_at';

export interface SqlExecutor {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

const { UUID_REGEX } = SUPERADMIN_SECURITY_THREATS_CONSTANTS;

export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function normalizeAuditMeta(meta: SecurityThreatsAuditMeta): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = meta.requestId && UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = meta.ipAddress?.trim() || '';
  const ipAddress =
    ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

export function mapThreatRow(row: Record<string, unknown>): SecurityThreatRecord | null {
  const id = typeof row.id === 'string' && row.id.trim().length > 0 ? row.id : '';
  if (!id) return null;
  const rawSeverity = String(row.severity ?? 'MEDIUM').toUpperCase();
  const severity: SecurityThreatRecord['severity'] =
    rawSeverity === 'LOW' || rawSeverity === 'MEDIUM' || rawSeverity === 'HIGH' || rawSeverity === 'CRITICAL'
      ? rawSeverity
      : 'MEDIUM';
  const rawStatus = String(row.status ?? 'OPEN').toUpperCase();
  const status: SecurityThreatStatus = rawStatus === 'MITIGATED' ? 'MITIGATED' : 'OPEN';
  return {
    id,
    severity,
    sourceIp: typeof row.source_ip === 'string' ? row.source_ip : '',
    description: typeof row.description === 'string' ? row.description : '',
    status,
    detectedAt:
      typeof row.detected_at === 'string' && row.detected_at.trim().length > 0
        ? row.detected_at
        : typeof row.updated_at === 'string'
          ? row.updated_at
          : row.updated_at instanceof Date
            ? row.updated_at.toISOString()
            : new Date().toISOString(),
    targetEmail: typeof row.target_email === 'string' ? row.target_email : null,
    reason: typeof row.reason === 'string' ? row.reason : null,
    mitigatedAt: typeof row.mitigated_at === 'string' ? row.mitigated_at : null,
    mitigatedBy: typeof row.mitigated_by === 'string' ? row.mitigated_by : null,
  };
}

export function buildThreatsWhereClause(query: SecurityThreatsListQuery): {
  whereSql: string;
  params: unknown[];
} {
  const whereClauses: string[] = ['deleted_at IS NULL'];
  const params: unknown[] = [];
  if (query.severity !== 'ALL') {
    params.push(query.severity);
    whereClauses.push(`UPPER(severity) = $${params.length}`);
  }
  if (query.status !== 'ALL') {
    params.push(query.status);
    whereClauses.push(`UPPER(status) = $${params.length}`);
  }
  const search = query.search.trim();
  if (search.length > 0) {
    params.push(`%${escapeLikePattern(search)}%`);
    const p = `$${params.length}`;
    whereClauses.push(
      `(source_ip ILIKE ${p} ESCAPE '\\' OR description ILIKE ${p} ESCAPE '\\' OR COALESCE(target_email, '') ILIKE ${p} ESCAPE '\\' OR COALESCE(reason, '') ILIKE ${p} ESCAPE '\\')`,
    );
  }
  return { whereSql: whereClauses.join(' AND '), params };
}

async function resolveAuditableActorId(tx: SqlExecutor, actorId: string): Promise<string | null> {
  if (!UUID_REGEX.test(actorId)) return null;
  const rows = (await tx.query(
    `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [actorId],
  )) as Array<Record<string, unknown>>;
  return rows.length > 0 ? actorId : null;
}

export async function appendThreatsAuditAndOutbox(
  tx: SqlExecutor,
  operation: string,
  threatId: string,
  meta: SecurityThreatsAuditMeta,
  newValue: Record<string, unknown>,
): Promise<void> {
  const auditableActorId = await resolveAuditableActorId(tx, meta.actorId);
  const auditMeta = normalizeAuditMeta(meta);
  const eventType = THREATS_OPERATION_TO_EVENT[operation] ?? 'SECURITY.THREATS.REPORTED';

  await tx.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, new_value, ip_address
     ) VALUES ($1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS', 'SECURITY_THREAT', $5::text, $6::uuid, $7::jsonb, $8::inet)`,
    [randomUUID(), auditableActorId, auditMeta.actorRole, operation, threatId, auditMeta.requestId, JSON.stringify(newValue), auditMeta.ipAddress],
  );
  const outboxAggregateId = UUID_REGEX.test(threatId) ? threatId : auditableActorId ?? randomUUID();
  await tx.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
    [randomUUID(), randomUUID(), eventType, outboxAggregateId, JSON.stringify({ resourceId: threatId, actorId: meta.actorId, ...newValue })],
  );
}

export function mapThreatsPgError(err: unknown, fallbackCode: string, fallbackMessage: string): never {
  if (err instanceof HttpException) throw err;
  const code = (err as { code?: string; driverError?: { code?: string } } | null)?.code
    ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
  if (code === '23505') {
    throw new SuperadminSecurityThreatsConflictException('SECURITY.THREATS.CONFLICT', 'Security threat record already exists.', 'errors.conflict');
  }
  if (code === '22P02' || code === '23503' || code === '23514') {
    throw new SuperadminSecurityThreatsValidationException('SECURITY.THREATS.VALIDATION_FAILED', 'Invalid security threat data rejected by database constraint.', 'errors.validation_failed');
  }
  if ((err as { status?: number } | null)?.status === HttpStatus.NOT_FOUND) throw err as Error;
  throw new SuperadminSecurityThreatsInternalException(fallbackCode, fallbackMessage, 'errors.internal_error');
}
