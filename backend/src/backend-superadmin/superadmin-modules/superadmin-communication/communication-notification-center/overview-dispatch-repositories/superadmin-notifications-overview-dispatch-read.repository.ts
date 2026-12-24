// RESPONSIBILITY: Fail-closed PostgreSQL repository for superadmin notification dispatches (Rule 75 <= 200L, no soft-delete resurrection, LIKE escaped).
// FLOW: SuperadminNotificationsOverviewDispatchService -> SuperadminNotificationsOverviewDispatchReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminNotificationsOverviewDispatchInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-exceptions/superadmin-notifications-overview-dispatch-exceptions.js';
import {
  DISPATCH_SELECT_COLUMNS,
  DISPATCH_UUID_REGEX,
  escapeLikePattern,
  mapDispatchRow,
  type DispatchQueryExecutorLike,
  type NotificationDispatchRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-repositories/superadmin-notifications-overview-dispatch-helpers.js';
import {
  fanOutToTenantNotifications,
  writeDispatchAuditOutboxAndLogs,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-repositories/superadmin-notifications-overview-dispatch-write.helpers.js';
import type {
  NotificationDispatchAuditContext,
  NotificationDispatchFilter,
  NotificationDispatchRecord,
  NotificationDispatchTargetAccount,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-types/superadmin-notifications-overview-dispatch-record.types.js';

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

  /**
   * Lists non-deleted dispatches with parameterized filters, escaped ILIKE search, and deterministic ordering.
   */
  async findAllAsync(filter: NotificationDispatchFilter = {}): Promise<NotificationDispatchRecord[]> {
    const ds = this.assertReady();
    try {
      const conditions: string[] = ['deleted_at IS NULL'];
      const params: unknown[] = [];
      if (filter.category && filter.category !== 'ALL') { params.push(filter.category); conditions.push(`category = $${params.length}`); }
      if (filter.status && filter.status !== 'ALL') { params.push(filter.status); conditions.push(`status = $${params.length}`); }
      if (filter.targetScope && filter.targetScope !== 'ALL') { params.push(filter.targetScope); conditions.push(`target_scope = $${params.length}`); }
      if (filter.channel && filter.channel !== 'ALL') { params.push(filter.channel); conditions.push(`channels @> jsonb_build_array($${params.length}::text)`); }
      if (filter.search && filter.search.trim().length > 0) {
        params.push(escapeLikePattern(filter.search.trim()));
        conditions.push(`(title ILIKE $${params.length} ESCAPE '\\' OR COALESCE(message,'') ILIKE $${params.length} ESCAPE '\\' OR COALESCE(target_account->>'name','') ILIKE $${params.length} ESCAPE '\\')`);
      }
      const limit = Math.min(200, Math.max(1, Number.isFinite(Number(filter.limit)) ? Number(filter.limit) : 100));
      const page = Math.max(1, Number.isFinite(Number(filter.page)) ? Number(filter.page) : 1);
      const offset = (page - 1) * limit;

      const rows = (await ds.query(
        `SELECT ${DISPATCH_SELECT_COLUMNS} FROM public.superadmin_notifications_dispatch_records
         WHERE ${conditions.join(' AND ')} ORDER BY updated_at DESC, id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      )) as NotificationDispatchRow[];
      return rows.map((r) => mapDispatchRow(r));
    } catch (error) {
      if (error instanceof SuperadminNotificationsOverviewDispatchInternalException) throw error;
      throw new SuperadminNotificationsOverviewDispatchInternalException('NOTIFICATIONS.DISPATCH.QUERY_FAILED', 'Failed to query notification dispatches from PostgreSQL.');
    }
  }

  /**
   * Finds one active notification dispatch by ID.
   */
  async findByIdAsync(id: string): Promise<NotificationDispatchRecord | undefined> {
    if (!id || !id.trim()) return undefined;
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT ${DISPATCH_SELECT_COLUMNS} FROM public.superadmin_notifications_dispatch_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id.trim()],
      )) as NotificationDispatchRow[];
      return rows[0] ? mapDispatchRow(rows[0]) : undefined;
    } catch (error) {
      if (error instanceof SuperadminNotificationsOverviewDispatchInternalException) throw error;
      throw new SuperadminNotificationsOverviewDispatchInternalException('NOTIFICATIONS.DISPATCH.QUERY_FAILED', 'Failed to load notification dispatch from PostgreSQL.');
    }
  }

  /**
   * Looks up one active target library account; fails closed on DB errors instead of returning null.
   */
  async lookupTargetAccountAsync(accountId: string): Promise<NotificationDispatchTargetAccount | null> {
    const ds = this.assertReady();
    if (!DISPATCH_UUID_REGEX.test(accountId)) return null;
    try {
      const rows = (await ds.query(
        `SELECT l.id::text AS id, l.name, l.code, COALESCE(l.contact_email, '') AS email,
                COALESCE(l.contact_phone, '') AS phone, COALESCE(p.name, 'Standard') AS plan_name,
                COALESCE(p.branch_limit, 1)::int AS branch_count, UPPER(l.status) AS status
         FROM public.libraries l
         LEFT JOIN LATERAL (
           SELECT s.plan_id FROM public.superadmin_saas_subscriptions s
           WHERE s.library_id = l.id AND s.deleted_at IS NULL ORDER BY s.created_at DESC LIMIT 1
         ) sub ON true
         LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
         WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1`,
        [accountId],
      )) as Array<Record<string, unknown>>;
      const row = rows[0];
      if (!row) return null;
      const rawStatus = String(row.status ?? 'ACTIVE');
      const status: 'ACTIVE' | 'SUSPENDED' | 'TRIAL' = rawStatus === 'SUSPENDED' ? 'SUSPENDED' : rawStatus === 'TRIAL' ? 'TRIAL' : 'ACTIVE';
      return {
        id: String(row.id), name: row.name ? String(row.name) : '', code: String(row.code ?? ''),
        email: String(row.email ?? ''), phone: String(row.phone ?? ''), planName: String(row.plan_name ?? 'Standard'),
        branchCount: Number(row.branch_count ?? 1), status,
      };
    } catch (error) {
      if (error instanceof SuperadminNotificationsOverviewDispatchInternalException) throw error;
      throw new SuperadminNotificationsOverviewDispatchInternalException('NOTIFICATIONS.DISPATCH.QUERY_FAILED', 'Failed to look up target library account from PostgreSQL.');
    }
  }

  /**
   * Inserts or updates an active dispatch without resurrecting soft-deleted rows; commits audit/outbox/logs atomically.
   */
  async saveAsync(record: NotificationDispatchRecord, audit?: NotificationDispatchAuditContext): Promise<NotificationDispatchRecord> {
    const ds = this.assertReady();
    try {
      const executeSave = async (executor: DispatchQueryExecutorLike): Promise<NotificationDispatchRecord> => {
        const rawResult = await executor.query(
          `INSERT INTO public.superadmin_notifications_dispatch_records (
             id, category, title, message, target_scope, target_account_id, target_role, target_account, target_recipient,
             channels, priority, status, failure_reason, retry_count, max_retries, created_at, sent_at, delivered_at,
             last_retry_at, idempotency_key, is_read, updated_at
           )
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10::jsonb,$11,$12,$13,$14,$15,$16::timestamptz,$17::timestamptz,$18::timestamptz,$19::timestamptz,$20,$21,NOW())
           ON CONFLICT (id) DO UPDATE SET
             category = EXCLUDED.category, title = EXCLUDED.title, message = EXCLUDED.message, target_scope = EXCLUDED.target_scope,
             target_account_id = EXCLUDED.target_account_id, target_role = EXCLUDED.target_role, target_account = EXCLUDED.target_account,
             target_recipient = EXCLUDED.target_recipient, channels = EXCLUDED.channels, priority = EXCLUDED.priority,
             status = EXCLUDED.status, failure_reason = EXCLUDED.failure_reason, retry_count = EXCLUDED.retry_count,
             max_retries = EXCLUDED.max_retries, sent_at = EXCLUDED.sent_at, delivered_at = EXCLUDED.delivered_at,
             last_retry_at = EXCLUDED.last_retry_at, idempotency_key = EXCLUDED.idempotency_key, is_read = EXCLUDED.is_read, updated_at = NOW()
           WHERE public.superadmin_notifications_dispatch_records.deleted_at IS NULL
           RETURNING id`,
          [
            record.id, record.category, record.title, record.message ?? null, record.targetScope, record.targetAccountId ?? null,
            record.targetRole ?? null, record.targetAccount ? JSON.stringify(record.targetAccount) : null,
            record.targetRecipient ? JSON.stringify(record.targetRecipient) : null, JSON.stringify(record.channels ?? []),
            record.priority, record.status, record.failureReason ?? null, Number(record.retryCount ?? 0), record.maxRetries ?? null,
            record.createdAt, record.sentAt ?? null, record.deliveredAt ?? null, record.lastRetryAt ?? null,
            record.idempotencyKey ?? null, Boolean(record.read),
          ],
        );
        const rows = Array.isArray(rawResult) && rawResult.length === 2 && Array.isArray(rawResult[0]) && typeof rawResult[1] === 'number'
          ? (rawResult[0] as unknown[])
          : (Array.isArray(rawResult) ? rawResult : []);
        if (rows.length === 0) {
          throw new SuperadminNotificationsOverviewDispatchInternalException('NOTIFICATIONS.DISPATCH.DELETED_CONFLICT', 'Cannot update a soft-deleted notification dispatch.');
        }
        if (audit) {
          await writeDispatchAuditOutboxAndLogs(executor, record, audit);
          if (audit.operation === 'COMMUNICATION.NOTIFICATION.DISPATCHED') {
            await fanOutToTenantNotifications(executor, record);
          }
        }
        return record;
      };
      return audit && typeof ds.transaction === 'function' ? await ds.transaction((m) => executeSave(m)) : await executeSave(ds);
    } catch (error) {
      if (error instanceof SuperadminNotificationsOverviewDispatchInternalException) throw error;
      throw new SuperadminNotificationsOverviewDispatchInternalException('NOTIFICATIONS.DISPATCH.SAVE_FAILED', 'Failed to persist notification dispatch to PostgreSQL.');
    }
  }
}
