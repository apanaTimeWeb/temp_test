// RESPONSIBILITY: Shared types, safe JSON parsing, row mapping, and audit/outbox helpers for notifications-templates.
// FLOW: SuperadminNotificationsTemplatesRepository -> templates-helpers.ts -> PostgreSQL (users, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

export interface NotificationTemplateChannelVariantRecord {
  readonly channel: 'EMAIL' | 'SMS' | 'WHATSAPP'; readonly enabled: boolean; readonly subject?: string; readonly body: string;
  readonly dltTemplateId?: string; readonly metaTemplateName?: string; readonly metaTemplateStatus?: 'APPROVED' | 'PENDING' | 'REJECTED';
}
export interface NotificationTemplateEntityRecord {
  readonly id: string; readonly category?: string; readonly name: string; readonly description: string;
  readonly defaultPriority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  readonly supportedChannels?: readonly ('EMAIL' | 'SMS' | 'WHATSAPP')[]; readonly variables?: readonly string[];
  readonly channelTemplates?: { readonly email: NotificationTemplateChannelVariantRecord; readonly sms: NotificationTemplateChannelVariantRecord; readonly whatsapp: NotificationTemplateChannelVariantRecord };
  readonly lastModified?: string; readonly modifiedBy?: string; readonly active?: boolean; readonly updatedAt: string;
}
export interface NotificationTemplateAuditContext {
  readonly actorId: string; readonly actorRole: string; readonly oldValue?: NotificationTemplateEntityRecord | null;
}

export interface NotificationTemplateRow {
  readonly id: string;
  readonly category: string | null;
  readonly name: string;
  readonly description: string;
  readonly default_priority: NotificationTemplateEntityRecord['defaultPriority'];
  readonly supported_channels: NotificationTemplateEntityRecord['supportedChannels'] | string | null;
  readonly variables: NotificationTemplateEntityRecord['variables'] | string | null;
  readonly channel_templates: NotificationTemplateEntityRecord['channelTemplates'] | string | null;
  readonly last_modified: string | null;
  readonly modified_by: string | null;
  readonly active: boolean;
  readonly updated_at: Date | string;
}

export interface QueryExecutorLike {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const TEMPLATE_SELECT_COLUMNS =
  'id, category, name, description, default_priority, supported_channels, variables, channel_templates, last_modified, modified_by, active, updated_at';

function parseJsonColumn<T>(value: T | string | null | undefined): T | undefined {
  if (value == null) return undefined;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value) as T;
  } catch {
    return undefined;
  }
}

export function mapTemplateRow(row: NotificationTemplateRow): NotificationTemplateEntityRecord {
  const supportedChannels = parseJsonColumn(row.supported_channels);
  const variables = parseJsonColumn(row.variables);
  const channelTemplates = parseJsonColumn(row.channel_templates);
  return {
    id: row.id,
    ...(row.category != null ? { category: row.category } : {}),
    name: row.name,
    description: row.description,
    defaultPriority: row.default_priority,
    ...(supportedChannels !== undefined ? { supportedChannels } : {}),
    ...(variables !== undefined ? { variables } : {}),
    ...(channelTemplates !== undefined ? { channelTemplates } : {}),
    ...(row.last_modified != null ? { lastModified: row.last_modified } : {}),
    ...(row.modified_by != null ? { modifiedBy: row.modified_by } : {}),
    active: Boolean(row.active),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

export async function writeTemplateAuditAndOutbox(
  executor: QueryExecutorLike,
  record: NotificationTemplateEntityRecord,
  audit: NotificationTemplateAuditContext,
): Promise<void> {
  const requestId = randomUUID();
  const eventId = randomUUID();
  const validResourceId = UUID_REGEX.test(record.id) ? record.id : null;
  const aggregateId = validResourceId ?? randomUUID();

  let resolvedActorId: string | null = null;
  if (UUID_REGEX.test(audit.actorId)) {
    const userRows = (await executor.query('SELECT id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1', [audit.actorId])) as Array<{ id: string }>;
    if (Array.isArray(userRows) && userRows.length > 0) resolvedActorId = audit.actorId;
  }

  await executor.query(
    `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, old_value, new_value, library_id)
     VALUES (gen_random_uuid(), $1, $2, 'COMMUNICATION.TEMPLATE.UPSERTED', CURRENT_TIMESTAMP, 'SUCCESS', 'NOTIFICATION_TEMPLATE', $3, $4, $5::jsonb, $6::jsonb, NULL)`,
    [resolvedActorId, audit.actorRole, validResourceId, requestId, audit.oldValue ? JSON.stringify(audit.oldValue) : null, JSON.stringify(record)],
  );
  await executor.query(
    `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
     VALUES (gen_random_uuid(), $1, 'COMMUNICATION.TEMPLATE.UPSERTED', $2, $3::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
    [eventId, aggregateId, JSON.stringify({ templateId: record.id, name: record.name })],
  );
}
