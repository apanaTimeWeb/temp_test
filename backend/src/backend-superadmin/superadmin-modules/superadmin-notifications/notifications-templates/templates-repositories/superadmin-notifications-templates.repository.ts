// RESPONSIBILITY: Persistence layer for notifications-templates (notifications templates): parameterized data access on superadmin_notifications_templates_records; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminNotificationsTemplatesService -> SuperadminNotificationsTemplatesRepository -> PostgreSQL (superadmin_notifications_templates_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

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
  private schemaEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTables(): Promise<boolean> {
    if (!this.dataSource?.isInitialized) return false;
    if (this.schemaEnsured) return true;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_notifications_templates_records (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_notifications_templates_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    this.schemaEnsured = true;
    return true;
  }

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: readonly NotificationTemplateEntityRecord[]): void {
    this.templates.clear();
    for (const item of items) this.templates.set(item.id, item);
  }

  /**
   * @description Executes findAll operation.
   * @returns Operation result.
   */
  findAll(): NotificationTemplateEntityRecord[] {
    return Array.from(this.templates.values());
  }

  /**
   * @description Executes findAllAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findAllAsync(): Promise<NotificationTemplateEntityRecord[]> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_notifications_templates_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: NotificationTemplateEntityRecord }>;
      if (rows.length > 0) return rows.map((r) => r.payload);
      if (this.templates.size > 0) {
        for (const rec of this.templates.values()) {
          await this.dataSource!.query(
            `INSERT INTO public.superadmin_notifications_templates_records (id, payload, updated_at)
             VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (id) DO NOTHING`,
            [rec.id, JSON.stringify(rec)],
          );
        }
      }
    }
    return Array.from(this.templates.values());
  }

  /**
   * @description Executes save operation.
   * @returns Operation result.
   */
  save(record: NotificationTemplateEntityRecord): NotificationTemplateEntityRecord {
    this.templates.set(record.id, record);
    return record;
  }

  /**
   * @description Executes saveAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveAsync(record: NotificationTemplateEntityRecord): Promise<NotificationTemplateEntityRecord> {
    this.templates.set(record.id, record);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_notifications_templates_records (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.id, JSON.stringify(record)],
      );
    }
    return record;
  }
}
