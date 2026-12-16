// RESPONSIBILITY: Fail-closed PostgreSQL repository for superadmin notification dispatches.
// FLOW: SuperadminNotificationsOverviewDispatchService -> SuperadminNotificationsOverviewDispatchReadRepository -> PostgreSQL (superadmin_notifications_dispatch_records)

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminNotificationsOverviewDispatchInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-exceptions/superadmin-notifications-overview-dispatch-exceptions.js';
import type {
  NotificationDispatchAuditContext,
  NotificationDispatchFilter,
  NotificationDispatchRecord,
  NotificationDispatchTargetAccount,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-types/superadmin-notifications-overview-dispatch-record.types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DISPATCH_SELECT_COLUMNS =
  'id, category, title, message, target_scope, target_account_id, target_role, target_account, target_recipient, channels, priority, status, failure_reason, retry_count, max_retries, created_at, sent_at, delivered_at, last_retry_at, idempotency_key, is_read';

interface NotificationDispatchRow {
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

function parseJsonValue<T>(value: T | string | null | undefined): T | undefined {
  if (value == null) return undefined;
  return typeof value === 'string' ? (JSON.parse(value) as T) : value;
}

function toIsoDateNullable(value: Date | string | null | undefined): string | null | undefined {
  if (value == null) return undefined;
  return value instanceof Date ? value.toISOString() : String(value);
}

function mapDispatchRow(row: NotificationDispatchRow): NotificationDispatchRecord {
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

interface QueryExecutorLike {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

@Injectable()
export class SuperadminNotificationsOverviewDispatchReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminNotificationsOverviewDispatchInternalException(
        'NOTIFICATIONS.DISPATCH.DATASOURCE_UNAVAILABLE',
        'Authoritative PostgreSQL DataSource is not initialized for notification dispatches.',
      );
    }
    return this.dataSource;
  }

  async findAllAsync(filter: NotificationDispatchFilter = {}): Promise<NotificationDispatchRecord[]> {
    const ds = this.assertReady();
    try {
      const conditions: string[] = ['deleted_at IS NULL'];
      const params: unknown[] = [];

      if (filter.category && filter.category !== 'ALL') {
        params.push(filter.category);
        conditions.push(`category = $${params.length}`);
      }
      if (filter.status && filter.status !== 'ALL') {
        params.push(filter.status);
        conditions.push(`status = $${params.length}`);
      }
      if (filter.targetScope && filter.targetScope !== 'ALL') {
        params.push(filter.targetScope);
        conditions.push(`target_scope = $${params.length}`);
      }
      if (filter.channel && filter.channel !== 'ALL') {
        params.push(filter.channel);
        conditions.push(`channels @> jsonb_build_array($${params.length}::text)`);
      }
      if (filter.search && filter.search.trim().length > 0) {
        params.push(`%${filter.search.trim()}%`);
        conditions.push(
          `(title ILIKE $${params.length} OR COALESCE(message,'') ILIKE $${params.length} OR COALESCE(target_account->>'name','') ILIKE $${params.length})`,
        );
      }

      const limit = Math.min(200, Math.max(1, filter.limit ?? 100));
      const page = Math.max(1, filter.page ?? 1);
      const offset = (page - 1) * limit;

      const rows = (await ds.query(
        `SELECT ${DISPATCH_SELECT_COLUMNS}
         FROM public.superadmin_notifications_dispatch_records
         WHERE ${conditions.join(' AND ')}
         ORDER BY updated_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      )) as NotificationDispatchRow[];
      return rows.map((r) => mapDispatchRow(r));
    } catch (error) {
      if (error instanceof SuperadminNotificationsOverviewDispatchInternalException) {
        throw error;
      }
      throw new SuperadminNotificationsOverviewDispatchInternalException(
        'NOTIFICATIONS.DISPATCH.QUERY_FAILED',
        'Failed to query notification dispatches from PostgreSQL.',
      );
    }
  }

  async findByIdAsync(id: string): Promise<NotificationDispatchRecord | undefined> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT ${DISPATCH_SELECT_COLUMNS} FROM public.superadmin_notifications_dispatch_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as NotificationDispatchRow[];
      return rows[0] ? mapDispatchRow(rows[0]) : undefined;
    } catch (error) {
      if (error instanceof SuperadminNotificationsOverviewDispatchInternalException) {
        throw error;
      }
      throw new SuperadminNotificationsOverviewDispatchInternalException(
        'NOTIFICATIONS.DISPATCH.QUERY_FAILED',
        'Failed to load notification dispatch from PostgreSQL.',
      );
    }
  }

  async lookupTargetAccountAsync(accountId: string): Promise<NotificationDispatchTargetAccount | null> {
    const ds = this.assertReady();
    if (!UUID_REGEX.test(accountId)) return null;
    try {
      const rows = (await ds.query(
        `SELECT
           l.id::text AS id,
           l.name,
           l.code,
           COALESCE(l.contact_email, '') AS email,
           COALESCE(l.contact_phone, '') AS phone,
           COALESCE(p.name, 'Standard') AS plan_name,
           COALESCE(p.branch_limit, 1)::int AS branch_count,
           UPPER(l.status) AS status
         FROM public.libraries l
         LEFT JOIN LATERAL (
           SELECT s.plan_id
           FROM public.superadmin_saas_subscriptions s
           WHERE s.library_id = l.id AND s.deleted_at IS NULL
           ORDER BY s.created_at DESC
           LIMIT 1
         ) sub ON true
         LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
         WHERE l.id = $1::uuid AND l.deleted_at IS NULL
         LIMIT 1`,
        [accountId],
      )) as Array<Record<string, unknown>>;
      const row = rows[0];
      if (!row) return null;
      const rawStatus = String(row.status ?? 'ACTIVE');
      const status: 'ACTIVE' | 'SUSPENDED' | 'TRIAL' =
        rawStatus === 'SUSPENDED' ? 'SUSPENDED' : rawStatus === 'TRIAL' ? 'TRIAL' : 'ACTIVE';
      return {
        id: String(row.id),
        name: String(row.name ?? 'Library Account'),
        code: String(row.code ?? ''),
        email: String(row.email ?? ''),
        phone: String(row.phone ?? ''),
        planName: String(row.plan_name ?? 'Standard'),
        branchCount: Number(row.branch_count ?? 1),
        status,
      };
    } catch {
      return null;
    }
  }

  private async writeAuditOutboxAndDeliveryLogsAsync(
    executor: QueryExecutorLike,
    record: NotificationDispatchRecord,
    audit: NotificationDispatchAuditContext,
  ): Promise<void> {
    if (audit.recordDeliveryLogs) {
      for (const ch of record.channels) {
        if (ch !== 'EMAIL' && ch !== 'SMS' && ch !== 'WHATSAPP') continue;
        const recipient =
          audit.recipientOverride ||
          record.targetRecipient?.email ||
          record.targetRecipient?.phone ||
          record.targetAccount?.email ||
          record.targetAccount?.phone ||
          record.targetRecipient?.name ||
          record.targetScope;
        await executor.query(
          `INSERT INTO public.superadmin_notifications_delivery_logs_records (id, channel, recipient, status, sent_at)
           VALUES ($1, $2, $3, 'SENT', NOW())`,
          [randomUUID(), ch, String(recipient).slice(0, 200)],
        );
      }
    }

    const requestId = randomUUID();
    const eventId = randomUUID();
    const validResourceId = UUID_REGEX.test(record.id) ? record.id : null;
    const aggregateId = validResourceId ?? randomUUID();

    let resolvedActorId: string | null = null;
    if (UUID_REGEX.test(audit.actorId)) {
      const userRows = (await executor.query(
        `SELECT id FROM public.users WHERE id = $1::uuid LIMIT 1`,
        [audit.actorId],
      )) as Array<{ id: string }>;
      if (Array.isArray(userRows) && userRows.length > 0) {
        resolvedActorId = audit.actorId;
      }
    }

    await executor.query(
      `INSERT INTO public.audit_logs (
         id, actor_id, actor_role, operation, occurred_at, outcome,
         resource_type, resource_id, request_id, old_value, new_value, library_id
       )
       VALUES (gen_random_uuid(), $1, $2, $3, CURRENT_TIMESTAMP, 'SUCCESS', 'NOTIFICATION', $4, $5, $6::jsonb, $7::jsonb, NULL)`,
      [
        resolvedActorId,
        audit.actorRole,
        audit.operation,
        validResourceId,
        requestId,
        audit.oldValue ? JSON.stringify(audit.oldValue) : null,
        JSON.stringify(record),
      ],
    );

    await executor.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
       )
       VALUES (gen_random_uuid(), $1, $2, $3, $4::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
      [
        eventId,
        audit.operation,
        aggregateId,
        JSON.stringify({ resourceId: record.id, channels: record.channels, status: record.status }),
      ],
    );
  }

  private mapTenantNotificationCategory(category: string): string {
    switch (category) {
      case 'PAYMENT_REMINDER':
        return 'Finance';
      default:
        return 'Operations';
    }
  }

  private normalizeTenantNotificationPriority(priority: string): 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' {
    const upper = priority.trim().toUpperCase();
    if (upper === 'LOW' || upper === 'MEDIUM' || upper === 'HIGH' || upper === 'URGENT') {
      return upper;
    }
    return 'MEDIUM';
  }

  private async fanOutToTenantNotificationsAsync(
    executor: QueryExecutorLike,
    record: NotificationDispatchRecord,
  ): Promise<void> {
    const deliversToTenantPortal =
      record.targetRole === 'ALL_ROLES' ||
      record.targetRole === 'LIBRARY_ADMIN' ||
      record.targetRole === 'BRANCH_MANAGER' ||
      record.targetRole === 'STAFF';
    if (!deliversToTenantPortal) return;

    let targets: Array<{ library_id: string; branch_id: string }> = [];
    if (record.targetScope === 'BRANCH_SPECIFIC' && record.targetAccountId && UUID_REGEX.test(record.targetAccountId)) {
      targets = (await executor.query(
        `SELECT b.library_id::text AS library_id, b.id::text AS branch_id
           FROM public.branches b
           INNER JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
          WHERE b.id = $1::uuid AND b.deleted_at IS NULL
          LIMIT 1`,
        [record.targetAccountId],
      )) as Array<{ library_id: string; branch_id: string }>;
    } else if (record.targetScope === 'ACCOUNT_SPECIFIC' && record.targetAccountId && UUID_REGEX.test(record.targetAccountId)) {
      targets = (await executor.query(
        `SELECT l.id::text AS library_id, b.id::text AS branch_id
           FROM public.libraries l
           INNER JOIN LATERAL (
             SELECT br.id
               FROM public.branches br
              WHERE br.library_id = l.id AND br.deleted_at IS NULL
              ORDER BY br.created_at ASC
              LIMIT 1
           ) b ON true
          WHERE l.id = $1::uuid AND l.deleted_at IS NULL
         UNION ALL
         SELECT br.library_id::text AS library_id, br.id::text AS branch_id
           FROM public.branches br
           INNER JOIN public.libraries l ON l.id = br.library_id AND l.deleted_at IS NULL
          WHERE br.id = $1::uuid AND br.deleted_at IS NULL
          LIMIT 1`,
        [record.targetAccountId],
      )) as Array<{ library_id: string; branch_id: string }>;
    } else if (record.targetScope === 'GLOBAL' || record.targetScope === 'ROLE_SPECIFIC') {
      targets = (await executor.query(
        `SELECT l.id::text AS library_id, b.id::text AS branch_id
           FROM public.libraries l
           INNER JOIN LATERAL (
             SELECT br.id
               FROM public.branches br
              WHERE br.library_id = l.id AND br.deleted_at IS NULL
              ORDER BY br.created_at ASC
              LIMIT 1
           ) b ON true
          WHERE l.deleted_at IS NULL`,
        [],
      )) as Array<{ library_id: string; branch_id: string }>;
    }

    if (!Array.isArray(targets) || targets.length === 0) return;

    const category = this.mapTenantNotificationCategory(record.category);
    const priority = this.normalizeTenantNotificationPriority(record.priority);
    const title = (record.title ?? 'Notification').trim().slice(0, 160);
    const message = (record.message ?? record.title ?? '').trim();

    for (const target of targets) {
      if (!target.library_id || !target.branch_id) continue;
      await executor.query(
        `INSERT INTO public.admin_notifications (
           id, library_id, branch_id, title, message, category, priority, icon, action_link, is_read
         ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, NULL, false)`,
        [randomUUID(), target.library_id, target.branch_id, title, message, category, priority, '📢'],
      );
    }
  }

  async saveAsync(
    record: NotificationDispatchRecord,
    audit?: NotificationDispatchAuditContext,
  ): Promise<NotificationDispatchRecord> {
    const ds = this.assertReady();
    try {
      const executeSave = async (executor: QueryExecutorLike): Promise<NotificationDispatchRecord> => {
        await executor.query(
          `INSERT INTO public.superadmin_notifications_dispatch_records (
             id, category, title, message, target_scope, target_account_id, target_role,
             target_account, target_recipient, channels, priority, status, failure_reason,
             retry_count, max_retries, created_at, sent_at, delivered_at, last_retry_at,
             idempotency_key, is_read, updated_at
           )
           VALUES (
             $1, $2, $3, $4, $5, $6, $7,
             $8::jsonb, $9::jsonb, $10::jsonb, $11, $12, $13,
             $14, $15, $16::timestamptz, $17::timestamptz, $18::timestamptz, $19::timestamptz,
             $20, $21, NOW()
           )
           ON CONFLICT (id) DO UPDATE SET
             category = EXCLUDED.category,
             title = EXCLUDED.title,
             message = EXCLUDED.message,
             target_scope = EXCLUDED.target_scope,
             target_account_id = EXCLUDED.target_account_id,
             target_role = EXCLUDED.target_role,
             target_account = EXCLUDED.target_account,
             target_recipient = EXCLUDED.target_recipient,
             channels = EXCLUDED.channels,
             priority = EXCLUDED.priority,
             status = EXCLUDED.status,
             failure_reason = EXCLUDED.failure_reason,
             retry_count = EXCLUDED.retry_count,
             max_retries = EXCLUDED.max_retries,
             sent_at = EXCLUDED.sent_at,
             delivered_at = EXCLUDED.delivered_at,
             last_retry_at = EXCLUDED.last_retry_at,
             idempotency_key = EXCLUDED.idempotency_key,
             is_read = EXCLUDED.is_read,
             deleted_at = NULL,
             updated_at = NOW()`,
          [
            record.id,
            record.category,
            record.title,
            record.message ?? null,
            record.targetScope,
            record.targetAccountId ?? null,
            record.targetRole ?? null,
            record.targetAccount ? JSON.stringify(record.targetAccount) : null,
            record.targetRecipient ? JSON.stringify(record.targetRecipient) : null,
            JSON.stringify(record.channels ?? []),
            record.priority,
            record.status,
            record.failureReason ?? null,
            Number(record.retryCount ?? 0),
            record.maxRetries ?? null,
            record.createdAt,
            record.sentAt ?? null,
            record.deliveredAt ?? null,
            record.lastRetryAt ?? null,
            record.idempotencyKey ?? null,
            Boolean(record.read),
          ],
        );
        if (audit) {
          await this.writeAuditOutboxAndDeliveryLogsAsync(executor, record, audit);
          if (audit.operation === 'COMMUNICATION.NOTIFICATION.DISPATCHED') {
            await this.fanOutToTenantNotificationsAsync(executor, record);
          }
        }
        return record;
      };

      if (audit && typeof ds.transaction === 'function') {
        return await ds.transaction((manager) => executeSave(manager));
      }
      return await executeSave(ds);
    } catch (error) {
      if (error instanceof SuperadminNotificationsOverviewDispatchInternalException) {
        throw error;
      }
      throw new SuperadminNotificationsOverviewDispatchInternalException(
        'NOTIFICATIONS.DISPATCH.SAVE_FAILED',
        'Failed to persist notification dispatch to PostgreSQL.',
      );
    }
  }
}
