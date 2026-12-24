// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for notifications-templates (no soft-delete resurrection, Rule 75 <= 200L).
// FLOW: SuperadminNotificationsTemplatesService -> SuperadminNotificationsTemplatesRepository -> PostgreSQL (superadmin_notifications_templates_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminNotificationsTemplatesInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-exceptions/superadmin-notifications-templates-exceptions.js';
import {
  mapTemplateRow,
  TEMPLATE_SELECT_COLUMNS,
  writeTemplateAuditAndOutbox,
  type NotificationTemplateAuditContext,
  type NotificationTemplateChannelVariantRecord,
  type NotificationTemplateEntityRecord,
  type NotificationTemplateRow,
  type QueryExecutorLike,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-repositories/superadmin-notifications-templates-helpers.js';

export type { NotificationTemplateAuditContext, NotificationTemplateChannelVariantRecord, NotificationTemplateEntityRecord };

/**
 * Authoritative PostgreSQL repository for notification templates.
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

  /**
   * Lists active notification templates with deterministic ordering and bounded limit.
   */
  async findAllAsync(): Promise<NotificationTemplateEntityRecord[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT ${TEMPLATE_SELECT_COLUMNS} FROM public.superadmin_notifications_templates_records WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC LIMIT 200`,
      )) as NotificationTemplateRow[];
      return rows.map((r) => mapTemplateRow(r));
    } catch (error) {
      if (error instanceof SuperadminNotificationsTemplatesInternalException) throw error;
      throw new SuperadminNotificationsTemplatesInternalException('NOTIFICATIONS.TEMPLATES.QUERY_FAILED', 'Failed to query notification templates from PostgreSQL.');
    }
  }

  /**
   * Finds one active notification template by ID.
   */
  async findByIdAsync(id: string): Promise<NotificationTemplateEntityRecord | undefined> {
    if (!id || !id.trim()) return undefined;
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT ${TEMPLATE_SELECT_COLUMNS} FROM public.superadmin_notifications_templates_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id.trim()],
      )) as NotificationTemplateRow[];
      return rows[0] ? mapTemplateRow(rows[0]) : undefined;
    } catch (error) {
      if (error instanceof SuperadminNotificationsTemplatesInternalException) throw error;
      throw new SuperadminNotificationsTemplatesInternalException('NOTIFICATIONS.TEMPLATES.QUERY_FAILED', 'Failed to load notification template from PostgreSQL.');
    }
  }

  /**
   * Inserts or updates an active template without resurrecting soft-deleted rows; commits audit/outbox atomically.
   */
  async saveAsync(record: NotificationTemplateEntityRecord, audit?: NotificationTemplateAuditContext): Promise<NotificationTemplateEntityRecord> {
    const ds = this.assertReady();
    try {
      const executeSave = async (executor: QueryExecutorLike): Promise<NotificationTemplateEntityRecord> => {
        const rawResult = await executor.query(
          `INSERT INTO public.superadmin_notifications_templates_records (
             id, category, name, description, default_priority, supported_channels,
             variables, channel_templates, last_modified, modified_by, active, updated_at
           )
           VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8::jsonb, $9, $10, $11, NOW())
           ON CONFLICT (id) DO UPDATE SET
             category = EXCLUDED.category, name = EXCLUDED.name, description = EXCLUDED.description,
             default_priority = EXCLUDED.default_priority, supported_channels = EXCLUDED.supported_channels,
             variables = EXCLUDED.variables, channel_templates = EXCLUDED.channel_templates,
             last_modified = EXCLUDED.last_modified, modified_by = EXCLUDED.modified_by,
             active = EXCLUDED.active, updated_at = NOW()
           WHERE public.superadmin_notifications_templates_records.deleted_at IS NULL
           RETURNING id`,
          [
            record.id, record.category ?? null, record.name, record.description, record.defaultPriority,
            record.supportedChannels ? JSON.stringify(record.supportedChannels) : null,
            record.variables ? JSON.stringify(record.variables) : null,
            record.channelTemplates ? JSON.stringify(record.channelTemplates) : null,
            record.lastModified ?? null, record.modifiedBy ?? null, record.active ?? true,
          ],
        );
        const returningRows = Array.isArray(rawResult) && rawResult.length === 2 && Array.isArray(rawResult[0]) && typeof rawResult[1] === 'number'
          ? (rawResult[0] as unknown[])
          : (Array.isArray(rawResult) ? rawResult : []);
        if (returningRows.length === 0) {
          throw new SuperadminNotificationsTemplatesInternalException('NOTIFICATIONS.TEMPLATES.DELETED_CONFLICT', 'Cannot update a soft-deleted notification template.');
        }
        if (audit) await writeTemplateAuditAndOutbox(executor, record, audit);
        return record;
      };
      if (audit && typeof ds.transaction === 'function') {
        return await ds.transaction((manager) => executeSave(manager));
      }
      return await executeSave(ds);
    } catch (error) {
      if (error instanceof SuperadminNotificationsTemplatesInternalException) throw error;
      throw new SuperadminNotificationsTemplatesInternalException('NOTIFICATIONS.TEMPLATES.SAVE_FAILED', 'Failed to persist notification template to PostgreSQL.');
    }
  }
}
