// RESPONSIBILITY: Shared PostgreSQL row mapping and transactional audit/outbox helpers for communication-notices.
// FLOW: SuperadminCommunicationNoticesOverviewRepository -> overview-helpers.ts -> PostgreSQL (users, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import {
  NOTICE_DEFAULT_CATEGORY,
  normalizeNoticePriority,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-record.schema.js';
import type {
  CommunicationNoticeAudienceScope,
  CommunicationNoticeAuditContext,
  CommunicationNoticeDeliveryChannel,
  CommunicationNoticeRecord,
  CommunicationNoticeTargetRole,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-types/superadmin-communication-notices-record.types.js';

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const NOTICE_RETURNING_COLUMNS =
  'id, title, message, valid_till, priority, category, target_libraries_count, audience_scope, target_library_ids, target_roles, delivery_channels, status, posted_by, created_at, last_broadcast_at';

export const NOTICE_SELECT_WITH_AUTHOR_SQL =
  `n.id, n.title, n.message, n.valid_till, n.priority, n.category, n.target_libraries_count, n.audience_scope, n.target_library_ids, n.target_roles, n.delivery_channels, n.status, n.posted_by, COALESCE(NULLIF(BTRIM(u.display_name), ''), NULLIF(BTRIM(u.email), '')) AS posted_by_name, n.created_at, n.last_broadcast_at`;

export interface CommunicationNoticeRow {
  readonly id: string;
  readonly title: string;
  readonly message: string;
  readonly valid_till: string;
  readonly priority?: string | null;
  readonly category?: string | null;
  readonly target_libraries_count: number;
  readonly audience_scope?: CommunicationNoticeAudienceScope | null;
  readonly target_library_ids?: unknown;
  readonly target_roles?: unknown;
  readonly delivery_channels?: unknown;
  readonly status: CommunicationNoticeRecord['status'];
  readonly posted_by: string | null;
  readonly posted_by_name?: string | null;
  readonly created_at: Date | string;
  readonly last_broadcast_at: Date | string | null;
}

export interface QueryRunnerLike {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

/** Unwraps TypeORM PostgreSQL [rows, affectedCount] tuples safely across query modes. */
export function unwrapNoticeRows<T = Record<string, unknown>>(result: unknown): T[] {
  if (Array.isArray(result) && result.length === 2 && Array.isArray(result[0]) && typeof result[1] === 'number') {
    return result[0] as T[];
  }
  return Array.isArray(result) ? (result as T[]) : [];
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
    } catch { return []; }
  }
  return [];
}

export function mapNoticeRow(row: CommunicationNoticeRow): CommunicationNoticeRecord {
  const lastBroadcastAt = row.last_broadcast_at == null ? undefined
    : row.last_broadcast_at instanceof Date ? row.last_broadcast_at.toISOString() : String(row.last_broadcast_at);
  const rawRoles = toStringArray(row.target_roles).filter((r): r is CommunicationNoticeTargetRole => r === 'ADMIN' || r === 'MANAGER');
  const rawChannels = toStringArray(row.delivery_channels).filter((c): c is CommunicationNoticeDeliveryChannel => c === 'IN_APP' || c === 'WHATSAPP');
  const postedByName = typeof row.posted_by_name === 'string' && row.posted_by_name.trim() ? row.posted_by_name.trim() : undefined;
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    validTill: row.valid_till,
    priority: normalizeNoticePriority(row.priority),
    category: typeof row.category === 'string' && row.category.trim() ? row.category.trim() : NOTICE_DEFAULT_CATEGORY,
    targetLibrariesCount: Number(row.target_libraries_count ?? 0),
    audienceScope: row.audience_scope === 'SPECIFIC_LIBRARIES' ? 'SPECIFIC_LIBRARIES' : 'ALL_LIBRARIES',
    targetLibraryIds: toStringArray(row.target_library_ids),
    targetRoles: rawRoles.length > 0 ? rawRoles : ['ADMIN', 'MANAGER'],
    deliveryChannels: rawChannels.length > 0 ? rawChannels : ['IN_APP'],
    status: row.status,
    ...(row.posted_by != null ? { postedBy: row.posted_by } : {}),
    ...(postedByName !== undefined ? { postedByName } : {}),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    ...(lastBroadcastAt !== undefined ? { lastBroadcastAt } : {}),
  };
}

export async function resolveNoticeAuthorNameAsync(executor: QueryRunnerLike, postedBy: string | undefined): Promise<string | undefined> {
  if (!postedBy || !UUID_REGEX.test(postedBy)) return undefined;
  const rows = (await executor.query(
    `SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(email), '')) AS author_name FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [postedBy],
  )) as Array<{ author_name?: string | null }>;
  const name = Array.isArray(rows) ? rows[0]?.author_name : undefined;
  return typeof name === 'string' && name.trim() ? name.trim() : undefined;
}

export async function writeNoticeAuditAndOutboxAsync(executor: QueryRunnerLike, resourceId: string, audit: CommunicationNoticeAuditContext): Promise<void> {
  const requestId = audit.requestId && UUID_REGEX.test(audit.requestId) ? audit.requestId : randomUUID();
  const validResourceId = UUID_REGEX.test(resourceId) ? resourceId : null;
  let resolvedActorId: string | null = null;
  if (UUID_REGEX.test(audit.actorId)) {
    const userRows = (await executor.query('SELECT id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1', [audit.actorId])) as Array<{ id: string }>;
    if (Array.isArray(userRows) && userRows.length > 0) resolvedActorId = audit.actorId;
  }
  await executor.query(
    `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, old_value, new_value, ip_address, library_id)
     VALUES (gen_random_uuid(), $1, $2, $3, CURRENT_TIMESTAMP, 'SUCCESS', 'NOTICE', $4, $5, $6::jsonb, $7::jsonb, $8, NULL)`,
    [resolvedActorId, audit.actorRole, audit.operation, validResourceId, requestId, audit.oldValue ? JSON.stringify(audit.oldValue) : null, JSON.stringify(audit.newValue ?? { resourceId, actorId: audit.actorId }), audit.ipAddress ?? null],
  );
  await executor.query(
    `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
     VALUES (gen_random_uuid(), $1, $2, $3, $4::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
    [randomUUID(), audit.operation, validResourceId ?? randomUUID(), JSON.stringify({ resourceId, actorId: audit.actorId, operation: audit.operation, newValue: audit.newValue ?? null })],
  );
}
