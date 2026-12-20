// RESPONSIBILITY: Pure audit/JSON/error helpers for system-health-overview repository.
// FLOW: SuperadminSystemHealthOverviewReadRepository -> superadmin-system-health-overview-read.helpers.ts

import { isIP } from 'node:net';

import type { SystemHealthAuditMeta } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-types/superadmin-system-health-overview-types.js';

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function normalizeAuditMeta(meta: SystemHealthAuditMeta): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = meta.requestId && UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta.roleId?.trim() || 'SUPERADMIN';
  const ip = meta.ipAddress?.trim() || '';
  const ipAddress = ip.length > 0 && isIP(ip) !== 0 && !ip.includes('%') ? ip : null;
  return { requestId, actorRole, ipAddress };
}

export function safeJsonParse<T>(raw: T | string): T | null {
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function resolveAuditableActorId(
  tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
  actorId: string,
): Promise<string | null> {
  if (!UUID_REGEX.test(actorId)) return null;
  const rows = (await tx.query(
    `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [actorId],
  )) as Array<Record<string, unknown>>;
  return rows.length > 0 ? actorId : null;
}
