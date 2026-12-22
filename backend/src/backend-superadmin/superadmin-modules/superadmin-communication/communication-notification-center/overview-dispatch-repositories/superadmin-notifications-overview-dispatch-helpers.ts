// RESPONSIBILITY: Shared types, safe JSON parsing, LIKE escaping, and row mapping helpers for notifications-overview-dispatch.
// FLOW: SuperadminNotificationsOverviewDispatchReadRepository -> overview-dispatch-helpers.ts

import type { NotificationDispatchRecord } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-types/superadmin-notifications-overview-dispatch-record.types.js';

export const DISPATCH_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const DISPATCH_SELECT_COLUMNS =
  'id, category, title, message, target_scope, target_account_id, target_role, target_account, target_recipient, channels, priority, status, failure_reason, retry_count, max_retries, created_at, sent_at, delivered_at, last_retry_at, idempotency_key, is_read';

export interface NotificationDispatchRow {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly message: string | null;
  readonly target_scope: string;
  readonly target_account_id: string | null;
  readonly target_role: string | null;
  readonly target_account: NotificationDispatchRecord['targetAccount'] | string | null;
  readonly target_recipient: NotificationDispatchRecord['targetRecipient'] | string | null;
  readonly channels: readonly string[] | string;
  readonly priority: string;
  readonly status: NotificationDispatchRecord['status'];
  readonly failure_reason: string | null;
  readonly retry_count: number;
  readonly max_retries: number | null;
  readonly created_at: Date | string;
  readonly sent_at: Date | string | null;
  readonly delivered_at: Date | string | null;
  readonly last_retry_at: Date | string | null;
  readonly idempotency_key: string | null;
  readonly is_read: boolean;
}

export interface DispatchQueryExecutorLike {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

export function escapeLikePattern(raw: string): string {
  return `%${raw.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}

function parseJsonValue<T>(value: T | string | null | undefined): T | undefined {
  if (value == null) return undefined;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value) as T;
  } catch {
    return undefined;
  }
}

function toIsoDateNullable(value: Date | string | null | undefined): string | undefined {
  if (value == null) return undefined;
  return value instanceof Date ? value.toISOString() : String(value);
}

export function mapDispatchRow(row: NotificationDispatchRow): NotificationDispatchRecord {
  const targetAccount = parseJsonValue(row.target_account);
  const targetRecipient = parseJsonValue(row.target_recipient);
  const parsedChannels = parseJsonValue(row.channels) ?? [];
  const sentAt = toIsoDateNullable(row.sent_at);
  const deliveredAt = toIsoDateNullable(row.delivered_at);
  const lastRetryAt = toIsoDateNullable(row.last_retry_at);
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    ...(row.message != null ? { message: row.message } : {}),
    targetScope: row.target_scope,
    ...(row.target_account_id != null ? { targetAccountId: row.target_account_id } : {}),
    ...(row.target_role != null ? { targetRole: row.target_role } : {}),
    ...(targetAccount !== undefined ? { targetAccount } : {}),
    ...(targetRecipient !== undefined ? { targetRecipient } : {}),
    channels: Array.isArray(parsedChannels) ? parsedChannels : [],
    priority: row.priority,
    status: row.status,
    ...(row.failure_reason != null ? { failureReason: row.failure_reason } : {}),
    retryCount: Number(row.retry_count ?? 0),
    ...(row.max_retries != null ? { maxRetries: Number(row.max_retries) } : {}),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    ...(sentAt !== undefined ? { sentAt } : {}),
    ...(deliveredAt !== undefined ? { deliveredAt } : {}),
    ...(lastRetryAt !== undefined ? { lastRetryAt } : {}),
    ...(row.idempotency_key != null ? { idempotencyKey: row.idempotency_key } : {}),
    read: Boolean(row.is_read),
  };
}
