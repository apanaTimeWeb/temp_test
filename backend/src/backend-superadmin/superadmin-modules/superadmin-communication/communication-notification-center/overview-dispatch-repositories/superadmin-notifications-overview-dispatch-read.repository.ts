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
        conditions.push(`payload->>'category' = $${params.length}`);
      }
      if (filter.status && filter.status !== 'ALL') {
        params.push(filter.status);
        conditions.push(`payload->>'status' = $${params.length}`);
      }
      if (filter.targetScope && filter.targetScope !== 'ALL') {
        params.push(filter.targetScope);
        conditions.push(`payload->>'targetScope' = $${params.length}`);
      }
      if (filter.channel && filter.channel !== 'ALL') {
        params.push(filter.channel);
        conditions.push(`(payload->'channels') @> jsonb_build_array($${params.length}::text)`);
      }
      if (filter.search && filter.search.trim().length > 0) {
        params.push(`%${filter.search.trim()}%`);
        conditions.push(
          `(COALESCE(payload->>'title','') ILIKE $${params.length} OR COALESCE(payload->>'message','') ILIKE $${params.length} OR COALESCE(payload->'targetAccount'->>'name','') ILIKE $${params.length})`,
        );
      }

      const limit = Math.min(200, Math.max(1, filter.limit ?? 100));
      const page = Math.max(1, filter.page ?? 1);
      const offset = (page - 1) * limit;

      const rows = (await ds.query(
        `SELECT payload
         FROM public.superadmin_notifications_dispatch_records
         WHERE ${conditions.join(' AND ')}
         ORDER BY updated_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      )) as Array<{ payload: NotificationDispatchRecord }>;
      return rows.map((r) => r.payload);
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
        `SELECT payload FROM public.superadmin_notifications_dispatch_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as Array<{ payload: NotificationDispatchRecord }>;
      return rows[0]?.payload;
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

  async saveAsync(
    record: NotificationDispatchRecord,
    audit?: NotificationDispatchAuditContext,
  ): Promise<NotificationDispatchRecord> {
    const ds = this.assertReady();
    try {
      const executeSave = async (executor: QueryExecutorLike): Promise<NotificationDispatchRecord> => {
        await executor.query(
          `INSERT INTO public.superadmin_notifications_dispatch_records (id, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, deleted_at = NULL, updated_at = NOW()`,
          [record.id, JSON.stringify(record)],
        );
        if (audit) {
          await this.writeAuditOutboxAndDeliveryLogsAsync(executor, record, audit);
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
