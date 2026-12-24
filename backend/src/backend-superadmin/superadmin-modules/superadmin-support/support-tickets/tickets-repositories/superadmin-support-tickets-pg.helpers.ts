// RESPONSIBILITY: Audit metadata, PostgreSQL error mapping, and validation-code formatting helpers for support-tickets.
// FLOW: Repository & Service -> superadmin-support-tickets-pg.helpers.ts

import { isIP } from 'node:net';

import {
  SuperadminSupportTicketsConflictException,
  SuperadminSupportTicketsForbiddenException,
  SuperadminSupportTicketsInternalException,
  SuperadminSupportTicketsNotFoundException,
  SuperadminSupportTicketsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-exceptions/superadmin-support-tickets-exceptions.js';
import type { SupportTicketsAuditMeta } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-types/superadmin-support-tickets-record.types.js';

const PG_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function normalizeAuditMeta(meta: SupportTicketsAuditMeta): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = meta.requestId && PG_UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta.roleId?.trim() || 'SUPERADMIN';
  const ip = meta.ipAddress?.trim() || '';
  const ipAddress = ip.length > 0 && isIP(ip) !== 0 && !ip.includes('%') ? ip : null;
  return { requestId, actorRole, ipAddress };
}

export function mapSupportTicketsPgError(err: unknown, fallbackCode: string): never {
  if (
    err instanceof SuperadminSupportTicketsInternalException ||
    err instanceof SuperadminSupportTicketsValidationException ||
    err instanceof SuperadminSupportTicketsConflictException ||
    err instanceof SuperadminSupportTicketsNotFoundException ||
    err instanceof SuperadminSupportTicketsForbiddenException
  ) {
    throw err;
  }
  const obj = err && typeof err === 'object' ? (err as { code?: unknown; driverError?: { code?: unknown } }) : null;
  const code = obj?.code ?? obj?.driverError?.code;
  if (code === '22P02') throw new SuperadminSupportTicketsValidationException('SUPPORT.TICKETS.INVALID_IDENTIFIER', 'Invalid identifier format.');
  if (code === '23505') throw new SuperadminSupportTicketsConflictException('SUPPORT.TICKETS.CONFLICT', 'Support ticket already exists.');
  if (code === '23503') throw new SuperadminSupportTicketsValidationException('SUPPORT.TICKETS.REFERENCE_INVALID', 'Invalid reference record.');
  throw new SuperadminSupportTicketsInternalException(fallbackCode);
}

export async function resolveAuditableActorId(
  tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
  actorId: string,
): Promise<string | null> {
  if (!PG_UUID_REGEX.test(actorId)) return null;
  const rows = (await tx.query(
    `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [actorId],
  )) as Array<Record<string, unknown>>;
  return rows.length > 0 ? actorId : null;
}

export function formatSafeValidationCode(prefix: string, issues: ReadonlyArray<{ path: PropertyKey[] }>): string {
  const fields = Array.from(
    new Set(issues.map((i) => i.path.map(String).join('.')).filter((n) => /^[a-zA-Z0-9_.]+$/.test(n))),
  );
  return fields.length > 0 ? `${prefix}:${fields.join(',')}` : prefix;
}
