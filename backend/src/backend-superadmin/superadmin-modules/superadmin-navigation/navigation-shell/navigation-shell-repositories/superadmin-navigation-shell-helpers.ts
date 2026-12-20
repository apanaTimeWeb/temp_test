// RESPONSIBILITY: Shared audit/outbox, metadata normalization, and PG error-mapping helpers for navigation-shell.
import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

import type { DataSource } from 'typeorm';

import { SUPERADMIN_NAVIGATION_SHELL_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-constants/superadmin-navigation-shell-constants.js';
import type { NavigationShellAuditMeta } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-types/superadmin-navigation-shell.types.js';

export const NAV_SHELL_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function assertNavShellDataSource(dataSource?: DataSource): DataSource {
  if (!dataSource?.isInitialized) {
    throw new ServiceUnavailableException(SUPERADMIN_NAVIGATION_SHELL_CONSTANTS.ERROR_CODES.DATASOURCE_UNAVAILABLE);
  }
  return dataSource;
}

export function extractPgCode(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const err = error as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof err.code === 'string') return err.code;
  if (typeof err.driverError?.code === 'string') return err.driverError.code;
  return undefined;
}

export function mapNavShellPgError(error: unknown): never {
  if (
    error instanceof BadRequestException ||
    error instanceof ConflictException ||
    error instanceof NotFoundException ||
    error instanceof ServiceUnavailableException
  ) {
    throw error;
  }
  const code = extractPgCode(error);
  if (code === '23505') {
    throw new ConflictException(SUPERADMIN_NAVIGATION_SHELL_CONSTANTS.ERROR_CODES.CONFLICT);
  }
  if (code === '22P02' || code === '23503' || code === '23514') {
    throw new BadRequestException(SUPERADMIN_NAVIGATION_SHELL_CONSTANTS.ERROR_CODES.VALIDATION_FAILED);
  }
  throw new InternalServerErrorException(SUPERADMIN_NAVIGATION_SHELL_CONSTANTS.ERROR_CODES.PERSISTENCE_FAILED);
}

export function normalizeAuditMeta(meta: NavigationShellAuditMeta): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = NAV_SHELL_UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = meta.ipAddress?.trim() || '';
  const ipAddress = ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

export async function appendNavShellAuditAndOutbox(
  tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
  actorId: string,
  operation: string,
  aggregateId: string,
  meta: NavigationShellAuditMeta,
  newValue: Record<string, unknown>,
): Promise<void> {
  let auditableActorId: string | null = null;
  if (NAV_SHELL_UUID_REGEX.test(actorId)) {
    const rows = (await tx.query(
      `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<Record<string, unknown>>;
    auditableActorId = rows.length > 0 ? actorId : null;
  }
  const auditMeta = normalizeAuditMeta(meta);

  await tx.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, new_value, ip_address
     ) VALUES (
       $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
       'NAVIGATION_SHELL', $5::text, $6::uuid, $7::jsonb, $8::inet
     )`,
    [
      randomUUID(),
      auditableActorId,
      auditMeta.actorRole,
      operation,
      aggregateId,
      auditMeta.requestId,
      JSON.stringify(newValue),
      auditMeta.ipAddress,
    ],
  );

  const outboxAggregateId = NAV_SHELL_UUID_REGEX.test(aggregateId)
    ? aggregateId
    : NAV_SHELL_UUID_REGEX.test(actorId)
      ? actorId
      : randomUUID();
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
      JSON.stringify({ aggregateId, requestId: auditMeta.requestId, ...newValue }),
    ],
  );
}
