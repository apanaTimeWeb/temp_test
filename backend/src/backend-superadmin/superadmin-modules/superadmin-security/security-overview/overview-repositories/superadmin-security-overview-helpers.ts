// RESPONSIBILITY: Row mappers, audit/outbox writers, and safe PG error mapping for security-overview.
// FLOW: SuperadminSecurityOverviewReadRepository -> superadmin-security-overview-helpers.ts

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_SECURITY_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-constants/superadmin-security-overview-constants.js';
import { OVERVIEW_OPERATION_TO_EVENT } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-constants/superadmin-security-overview-events.constants.js';
import {
  SuperadminSecurityOverviewConflictException,
  SuperadminSecurityOverviewInternalException,
  SuperadminSecurityOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-exceptions/superadmin-security-overview-exceptions.js';
import type {
  SecurityOverviewAuditMeta,
  SecurityOverviewThreatEvent,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-types/superadmin-security-overview-types.js';

export interface ThreatDetailRow {
  readonly id: string;
  readonly severity?: string | null;
  readonly status?: string | null;
  readonly detected_at?: string | null;
  readonly title?: string | null;
  readonly description?: string | null;
  readonly source_ip?: string | null;
  readonly location?: string | null;
  readonly target_user?: string | null;
  readonly action_taken?: string | null;
  readonly updated_at?: Date | string;
}

export interface SqlExecutor {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

const { UUID_REGEX } = SUPERADMIN_SECURITY_OVERVIEW_CONSTANTS;

export function normalizeAuditMeta(meta: SecurityOverviewAuditMeta): {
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

export function mapThreatDetailRow(row: ThreatDetailRow): SecurityOverviewThreatEvent {
  const rawSeverity = String(row.severity ?? 'Medium').toUpperCase();
  const severity: SecurityOverviewThreatEvent['severity'] =
    rawSeverity === 'CRITICAL' ? 'Critical' : rawSeverity === 'HIGH' ? 'High' : rawSeverity === 'LOW' ? 'Low' : 'Medium';
  const rawStatus = String(row.status ?? 'Monitoring').toUpperCase();
  const status: SecurityOverviewThreatEvent['status'] =
    rawStatus === 'BLOCKED' ? 'Blocked' : rawStatus === 'MITIGATED' || rawStatus === 'RESOLVED' ? 'Mitigated' : 'Monitoring';
  return {
    id: row.id,
    timestamp:
      typeof row.detected_at === 'string' && row.detected_at
        ? row.detected_at
        : row.updated_at instanceof Date
          ? row.updated_at.toISOString()
          : String(row.updated_at ?? ''),
    event: String(row.title || row.description || 'Security Threat'),
    originIp: String(row.source_ip || '0.0.0.0'),
    location: String(row.location || 'Unknown'),
    targetUser: String(row.target_user || 'Platform'),
    severity,
    actionTaken: String(row.action_taken || (status === 'Blocked' ? 'Blocked' : 'Logged')),
    status,
  };
}

async function resolveAuditableActorId(tx: SqlExecutor, actorId: string): Promise<string | null> {
  if (!UUID_REGEX.test(actorId)) return null;
  const rows = (await tx.query(
    `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [actorId],
  )) as Array<Record<string, unknown>>;
  return rows.length > 0 ? actorId : null;
}

export async function appendOverviewAuditAndOutbox(
  tx: SqlExecutor,
  operation: string,
  resourceType: string,
  resourceId: string,
  meta: SecurityOverviewAuditMeta,
  newValue: Record<string, unknown>,
): Promise<void> {
  const auditableActorId = await resolveAuditableActorId(tx, meta.actorId);
  const auditMeta = normalizeAuditMeta(meta);
  const eventType = OVERVIEW_OPERATION_TO_EVENT[operation] ?? 'SECURITY.OVERVIEW.ISOLATION_PROBE_EXECUTED';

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

export function mapOverviewPgError(err: unknown, fallbackCode: string, fallbackMessage: string): never {
  if (err instanceof HttpException) throw err;
  const code = (err as { code?: string; driverError?: { code?: string } } | null)?.code
    ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
  if (code === '23505') {
    throw new SuperadminSecurityOverviewConflictException('SECURITY.OVERVIEW.CONFLICT', 'Security overview record conflicts with an existing entry.', 'errors.conflict');
  }
  if (code === '22P02' || code === '23503' || code === '23514') {
    throw new SuperadminSecurityOverviewValidationException('SECURITY.OVERVIEW.VALIDATION_FAILED', 'Invalid security overview data rejected by database constraint.', 'errors.validation_failed');
  }
  if ((err as { status?: number } | null)?.status === HttpStatus.NOT_FOUND) throw err as Error;
  throw new SuperadminSecurityOverviewInternalException(fallbackCode, fallbackMessage, 'errors.internal_error');
}
