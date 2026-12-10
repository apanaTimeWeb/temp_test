// RESPONSIBILITY: Persists and queries superadmin notification dispatches in PostgreSQL.
// FLOW: SuperadminNotificationsOverviewDispatchService -> SuperadminNotificationsOverviewDispatchReadRepository -> PostgreSQL (superadmin_notifications_dispatch_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type { NotificationDispatchRecord } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-overview-dispatch/overview-dispatch-types/superadmin-notifications-overview-dispatch-record.types.js';

@Injectable()
export class SuperadminNotificationsOverviewDispatchReadRepository {
  private readonly dispatches = new Map<string, NotificationDispatchRecord>();
  private schemaEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTables(): Promise<boolean> {
    if (!this.dataSource?.isInitialized) return false;
    if (this.schemaEnsured) return true;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_notifications_dispatch_records (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_notifications_dispatch_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    this.schemaEnsured = true;
    return true;
  }

  /**
   * @description Executes findAllAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findAllAsync(): Promise<NotificationDispatchRecord[]> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_notifications_dispatch_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: NotificationDispatchRecord }>;
      if (rows.length > 0) return rows.map((r) => r.payload);
    }
    return Array.from(this.dispatches.values());
  }

  async findByIdAsync(id: string): Promise<NotificationDispatchRecord | undefined> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_notifications_dispatch_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as Array<{ payload: NotificationDispatchRecord }>;
      if (rows[0]?.payload) return rows[0].payload;
    }
    return this.dispatches.get(id);
  }

  /**
   * @description Executes saveAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveAsync(record: NotificationDispatchRecord): Promise<NotificationDispatchRecord> {
    this.dispatches.set(record.id, record);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_notifications_dispatch_records (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.id, JSON.stringify(record)],
      );
    }
    return record;
  }
}
