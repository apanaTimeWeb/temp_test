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

const TEMPLATE_SELECT_COLUMNS =
  'id, category, name, description, default_priority, supported_channels, variables, channel_templates, last_modified, modified_by, active, updated_at';

interface NotificationTemplateRow {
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

function parseJsonColumn<T>(value: T | string | null | undefined): T | undefined {
  if (value == null) return undefined;
  return typeof value === 'string' ? (JSON.parse(value) as T) : value;
}

function mapTemplateRow(row: NotificationTemplateRow): NotificationTemplateEntityRecord {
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
        `SELECT ${TEMPLATE_SELECT_COLUMNS} FROM public.superadmin_notifications_templates_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as NotificationTemplateRow[];
      return rows.map((r) => mapTemplateRow(r));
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
        `SELECT ${TEMPLATE_SELECT_COLUMNS} FROM public.superadmin_notifications_templates_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as NotificationTemplateRow[];
      return rows[0] ? mapTemplateRow(rows[0]) : undefined;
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
          `INSERT INTO public.superadmin_notifications_templates_records (
             id, category, name, description, default_priority, supported_channels,
             variables, channel_templates, last_modified, modified_by, active, updated_at
           )
           VALUES (
             $1, $2, $3, $4, $5, $6::jsonb,
             $7::jsonb, $8::jsonb, $9, $10, $11, NOW()
           )
           ON CONFLICT (id) DO UPDATE SET
             category = EXCLUDED.category,
             name = EXCLUDED.name,
             description = EXCLUDED.description,
             default_priority = EXCLUDED.default_priority,
             supported_channels = EXCLUDED.supported_channels,
             variables = EXCLUDED.variables,
             channel_templates = EXCLUDED.channel_templates,
             last_modified = EXCLUDED.last_modified,
             modified_by = EXCLUDED.modified_by,
             active = EXCLUDED.active,
             deleted_at = NULL,
             updated_at = NOW()`,
          [
            record.id,
            record.category ?? null,
            record.name,
            record.description,
            record.defaultPriority,
            record.supportedChannels ? JSON.stringify(record.supportedChannels) : null,
            record.variables ? JSON.stringify(record.variables) : null,
            record.channelTemplates ? JSON.stringify(record.channelTemplates) : null,
            record.lastModified ?? null,
            record.modifiedBy ?? null,
            record.active ?? true,
          ],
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
