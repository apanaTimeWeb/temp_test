// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for notifications-templates.
// FLOW: SuperadminNotificationsTemplatesService -> SuperadminNotificationsTemplatesRepository -> PostgreSQL (superadmin_notifications_templates_records)

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminNotificationsTemplatesInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-exceptions/superadmin-notifications-templates-exceptions.js';

export interface NotificationTemplateChannelVariantRecord {
  readonly channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
  readonly enabled: boolean;
  readonly subject?: string;
  readonly body: string;
  readonly dltTemplateId?: string;
  readonly metaTemplateName?: string;
  readonly metaTemplateStatus?: 'APPROVED' | 'PENDING' | 'REJECTED';
}

export interface NotificationTemplateEntityRecord {
  readonly id: string;
  readonly category?: string;
  readonly name: string;
  readonly description: string;
  readonly defaultPriority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  readonly supportedChannels?: readonly ('EMAIL' | 'SMS' | 'WHATSAPP')[];
  readonly variables?: readonly string[];
  readonly channelTemplates?: {
    readonly email: NotificationTemplateChannelVariantRecord;
    readonly sms: NotificationTemplateChannelVariantRecord;
    readonly whatsapp: NotificationTemplateChannelVariantRecord;
  };
  readonly lastModified?: string;
  readonly modifiedBy?: string;
  readonly active?: boolean;
  readonly updatedAt: string;
}

export interface NotificationTemplateAuditContext {
  readonly actorId: string;
  readonly actorRole: string;
  readonly oldValue?: NotificationTemplateEntityRecord | null;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface QueryExecutorLike {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

/**
 * superadmin-notifications-templates.repository implementation.
 */
@Injectable()
export class SuperadminNotificationsTemplatesRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminNotificationsTemplatesInternalException(
        'NOTIFICATIONS.TEMPLATES.DATASOURCE_UNAVAILABLE',
        'Authoritative PostgreSQL DataSource is not initialized for notification templates.',
      );
    }
    return this.dataSource;
  }

  async findAllAsync(): Promise<NotificationTemplateEntityRecord[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_notifications_templates_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: NotificationTemplateEntityRecord }>;
      return rows.map((r) => r.payload);
    } catch (error) {
      if (error instanceof SuperadminNotificationsTemplatesInternalException) {
        throw error;
      }
      throw new SuperadminNotificationsTemplatesInternalException(
        'NOTIFICATIONS.TEMPLATES.QUERY_FAILED',
        'Failed to query notification templates from PostgreSQL.',
      );
    }
  }

  async findByIdAsync(id: string): Promise<NotificationTemplateEntityRecord | undefined> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_notifications_templates_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as Array<{ payload: NotificationTemplateEntityRecord }>;
      return rows[0]?.payload;
    } catch (error) {
      if (error instanceof SuperadminNotificationsTemplatesInternalException) {
        throw error;
      }
      throw new SuperadminNotificationsTemplatesInternalException(
        'NOTIFICATIONS.TEMPLATES.QUERY_FAILED',
        'Failed to load notification template from PostgreSQL.',
      );
    }
  }

  private async writeAuditAndOutboxAsync(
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
       VALUES (gen_random_uuid(), $1, $2, 'COMMUNICATION.TEMPLATE.UPSERTED', CURRENT_TIMESTAMP, 'SUCCESS', 'NOTIFICATION_TEMPLATE', $3, $4, $5::jsonb, $6::jsonb, NULL)`,
      [
        resolvedActorId,
        audit.actorRole,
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
       VALUES (gen_random_uuid(), $1, 'COMMUNICATION.TEMPLATE.UPSERTED', $2, $3::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
      [eventId, aggregateId, JSON.stringify({ templateId: record.id, name: record.name })],
    );
  }

  async saveAsync(
    record: NotificationTemplateEntityRecord,
    audit?: NotificationTemplateAuditContext,
  ): Promise<NotificationTemplateEntityRecord> {
    const ds = this.assertReady();
    try {
      const executeSave = async (executor: QueryExecutorLike): Promise<NotificationTemplateEntityRecord> => {
        await executor.query(
          `INSERT INTO public.superadmin_notifications_templates_records (id, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, deleted_at = NULL, updated_at = NOW()`,
          [record.id, JSON.stringify(record)],
        );
        if (audit) {
          await this.writeAuditAndOutboxAsync(executor, record, audit);
        }
        return record;
      };

      if (audit && typeof ds.transaction === 'function') {
        return await ds.transaction((manager) => executeSave(manager));
      }
      return await executeSave(ds);
    } catch (error) {
      if (error instanceof SuperadminNotificationsTemplatesInternalException) {
        throw error;
      }
      throw new SuperadminNotificationsTemplatesInternalException(
        'NOTIFICATIONS.TEMPLATES.SAVE_FAILED',
        'Failed to persist notification template to PostgreSQL.',
      );
    }
  }
}
