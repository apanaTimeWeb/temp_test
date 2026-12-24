// RESPONSIBILITY: Row mappers, audit/outbox helpers, and safe PG error mapping for security-ip-firewall.
// FLOW: SuperadminSecurityIpFirewallReadRepository -> superadmin-security-ip-firewall-helpers.ts

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_SECURITY_IP_FIREWALL_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-constants/superadmin-security-ip-firewall-constants.js';
import {
  SuperadminSecurityIpFirewallInternalException,
  SuperadminSecurityIpFirewallValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-exceptions/superadmin-security-ip-firewall-exceptions.js';

import type {
  IpFirewallAuditMeta,
  IpFirewallPageQuery,
  IpFirewallRuleRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-types/superadmin-security-ip-firewall-record.types.js';

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const IP_FIREWALL_SELECT_COLUMNS = 'id, cidr, action, reason, created_at';

export interface IpFirewallRow {
  readonly id: string;
  readonly cidr: string;
  readonly action: IpFirewallRuleRecord['action'];
  readonly reason: string;
  readonly created_at: Date | string;
}

export interface TxQueryPort {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

export function mapIpFirewallRow(row: IpFirewallRow): IpFirewallRuleRecord {
  return {
    id: row.id,
    cidr: row.cidr,
    action: row.action,
    reason: row.reason,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function buildIpFirewallWhere(query: IpFirewallPageQuery): { whereClause: string; params: unknown[] } {
  const conditions: string[] = ['deleted_at IS NULL'];
  const params: unknown[] = [];
  if (query.action === 'BLOCK' || query.action === 'ALLOW') {
    params.push(query.action);
    conditions.push(`UPPER(action) = $${params.length}`);
  }
  if (query.search?.trim()) {
    params.push(`%${escapeLikePattern(query.search.trim())}%`);
    conditions.push(`(cidr ILIKE $${params.length} ESCAPE '\\' OR reason ILIKE $${params.length} ESCAPE '\\')`);
  }
  return { whereClause: `WHERE ${conditions.join(' AND ')}`, params };
}

export function normalizeAuditMeta(meta: IpFirewallAuditMeta): {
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

export function mapIpFirewallPgError(err: unknown, fallbackCode: string, fallbackMessage: string): HttpException {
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
        errorCode: SUPERADMIN_SECURITY_IP_FIREWALL_CONSTANTS.ERROR_CODES.CONFLICT,
        message: 'IP firewall rule conflict detected.',
        statusCode: HttpStatus.CONFLICT,
        messageKey: 'errors.conflict',
      },
      HttpStatus.CONFLICT,
    );
  }
  if (pgCode === '22P02' || pgCode === '23503' || pgCode === '23514') {
    return new SuperadminSecurityIpFirewallValidationException(
      SUPERADMIN_SECURITY_IP_FIREWALL_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
      'Invalid IP firewall rule data.',
      'errors.validationFailed',
    );
  }
  return new SuperadminSecurityIpFirewallInternalException(fallbackCode, fallbackMessage);
}

async function resolveAuditableActorId(tx: TxQueryPort, actorId: string): Promise<string | null> {
  if (!UUID_REGEX.test(actorId)) return null;
  const rows = (await tx.query(
    `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [actorId],
  )) as Array<Record<string, unknown>>;
  return rows.length > 0 ? actorId : null;
}

export async function appendIpFirewallAuditAndOutbox(
  tx: TxQueryPort,
  eventType: string,
  resourceId: string,
  meta: IpFirewallAuditMeta,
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
       'IP_FIREWALL_RULE', $5::text, $6::uuid, $7::jsonb, $8::inet
     )`,
    [
      randomUUID(),
      auditableActorId,
      auditMeta.actorRole,
      eventType,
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
