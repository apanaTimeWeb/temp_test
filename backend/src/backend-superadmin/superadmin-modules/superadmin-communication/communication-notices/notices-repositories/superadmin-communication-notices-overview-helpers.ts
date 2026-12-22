// RESPONSIBILITY: Shared PostgreSQL row mapping and transactional audit/outbox helpers for communication-notices.
// FLOW: SuperadminCommunicationNoticesOverviewRepository -> overview-helpers.ts -> PostgreSQL (users, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import type {
  CommunicationNoticeAudienceScope,
  CommunicationNoticeAuditContext,
  CommunicationNoticeDeliveryChannel,
  CommunicationNoticeRecord,
  CommunicationNoticeTargetRole,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-types/superadmin-communication-notices-record.types.js';

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const NOTICE_SELECT_COLUMNS =
  'id, title, message, valid_till, target_libraries_count, audience_scope, target_library_ids, target_roles, delivery_channels, status, posted_by, created_at, last_broadcast_at';

export interface CommunicationNoticeRow {
  readonly id: string;
  readonly title: string;
  readonly message: string;
  readonly valid_till: string;
  readonly target_libraries_count: number;
  readonly audience_scope?: CommunicationNoticeAudienceScope | null;
  readonly target_library_ids?: unknown;
  readonly target_roles?: unknown;
  readonly delivery_channels?: unknown;
  readonly status: CommunicationNoticeRecord['status'];
  readonly posted_by: string | null;
  readonly created_at: Date | string;
  readonly last_broadcast_at: Date | string | null;
}

export interface QueryRunnerLike {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

function toIsoStringRequired(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

function toIsoStringOptional(value: Date | string | null | undefined): string | undefined {
  if (value == null) return undefined;
  return value instanceof Date ? value.toISOString() : String(value);
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function mapNoticeRow(row: CommunicationNoticeRow): CommunicationNoticeRecord {
  const lastBroadcastAt = toIsoStringOptional(row.last_broadcast_at);
  const audienceScope: CommunicationNoticeAudienceScope =
    row.audience_scope === 'SPECIFIC_LIBRARIES' ? 'SPECIFIC_LIBRARIES' : 'ALL_LIBRARIES';
  const rawRoles = toStringArray(row.target_roles).filter(
    (r): r is CommunicationNoticeTargetRole => r === 'ADMIN' || r === 'MANAGER',
  );
  const rawChannels = toStringArray(row.delivery_channels).filter(
    (c): c is CommunicationNoticeDeliveryChannel => c === 'IN_APP' || c === 'WHATSAPP',
  );
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    validTill: row.valid_till,
    targetLibrariesCount: Number(row.target_libraries_count ?? 0),
    audienceScope,
    targetLibraryIds: toStringArray(row.target_library_ids),
    targetRoles: rawRoles.length > 0 ? rawRoles : ['ADMIN', 'MANAGER'],
    deliveryChannels: rawChannels.length > 0 ? rawChannels : ['IN_APP'],
    status: row.status,
    ...(row.posted_by != null ? { postedBy: row.posted_by } : {}),
    createdAt: toIsoStringRequired(row.created_at),
    ...(lastBroadcastAt !== undefined ? { lastBroadcastAt } : {}),
  };
}

export async function writeNoticeAuditAndOutboxAsync(
  executor: QueryRunnerLike,
  resourceId: string,
  audit: CommunicationNoticeAuditContext,
): Promise<void> {
  const requestId = audit.requestId && UUID_REGEX.test(audit.requestId) ? audit.requestId : randomUUID();
  const eventId = randomUUID();
  const validResourceId = UUID_REGEX.test(resourceId) ? resourceId : null;
  const resolvedAggregateId = validResourceId ?? randomUUID();

  let resolvedActorId: string | null = null;
  if (UUID_REGEX.test(audit.actorId)) {
    const userRows = (await executor.query(
      'SELECT id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1',
      [audit.actorId],
    )) as Array<{ id: string }>;
    if (Array.isArray(userRows) && userRows.length > 0) {
      resolvedActorId = audit.actorId;
    }
  }

  const oldJson = audit.oldValue ? JSON.stringify(audit.oldValue) : null;
  const newJson = JSON.stringify(audit.newValue ?? { resourceId, actorId: audit.actorId });

  await executor.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, old_value, new_value, ip_address, library_id
     )
     VALUES (gen_random_uuid(), $1, $2, $3, CURRENT_TIMESTAMP, 'SUCCESS', 'NOTICE', $4, $5, $6::jsonb, $7::jsonb, $8, NULL)`,
    [resolvedActorId, audit.actorRole, audit.operation, validResourceId, requestId, oldJson, newJson, audit.ipAddress ?? null],
  );

  await executor.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     )
     VALUES (gen_random_uuid(), $1, $2, $3, $4::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
    [
      eventId,
      audit.operation,
      resolvedAggregateId,
      JSON.stringify({ resourceId, actorId: audit.actorId, operation: audit.operation, newValue: audit.newValue ?? null }),
    ],
  );
}
