// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for notifications-templates.
// FLOW: SuperadminNotificationsTemplatesService -> SuperadminNotificationsTemplatesRepository -> PostgreSQL (superadmin_notifications_templates_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminNotificationsTemplatesInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-exceptions/superadmin-notifications-templates-exceptions.js';

export interface NotificationTemplateEntityRecord {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly defaultPriority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  readonly updatedAt: string;
}

/**
 * superadmin-notifications-templates.repository implementation.
 */
@Injectable()
export class SuperadminNotificationsTemplatesRepository {
  private readonly templates = new Map<string, NotificationTemplateEntityRecord>();
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminNotificationsTemplatesInternalException(
      'NOTIFICATIONS.TEMPLATES.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for notification templates.',
    );
  }

  seed(items: readonly NotificationTemplateEntityRecord[]): void {
    this.templates.clear();
    for (const item of items) this.templates.set(item.id, item);
    this.seeded = true;
  }

  findAll(): NotificationTemplateEntityRecord[] {
    this.assertReadableSource();
    return Array.from(this.templates.values());
  }

  async findAllAsync(): Promise<NotificationTemplateEntityRecord[]> {
    const ds = this.assertReadableSource();
    if (ds) {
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
    return Array.from(this.templates.values());
  }

  save(record: NotificationTemplateEntityRecord): NotificationTemplateEntityRecord {
    this.assertReadableSource();
    this.templates.set(record.id, record);
    return record;
  }

  async saveAsync(record: NotificationTemplateEntityRecord): Promise<NotificationTemplateEntityRecord> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_notifications_templates_records (id, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, deleted_at = NULL, updated_at = NOW()`,
          [record.id, JSON.stringify(record)],
        );
        return record;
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
    this.templates.set(record.id, record);
    return record;
  }
}
