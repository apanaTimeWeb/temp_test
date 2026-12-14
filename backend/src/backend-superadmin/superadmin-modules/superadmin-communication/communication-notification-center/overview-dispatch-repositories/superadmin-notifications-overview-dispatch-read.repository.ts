// RESPONSIBILITY: Fail-closed PostgreSQL repository for superadmin notification dispatches.
// FLOW: SuperadminNotificationsOverviewDispatchService -> SuperadminNotificationsOverviewDispatchReadRepository -> PostgreSQL (superadmin_notifications_dispatch_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminNotificationsOverviewDispatchInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-exceptions/superadmin-notifications-overview-dispatch-exceptions.js';
import type { NotificationDispatchRecord } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-types/superadmin-notifications-overview-dispatch-record.types.js';

@Injectable()
export class SuperadminNotificationsOverviewDispatchReadRepository {
  private readonly dispatches = new Map<string, NotificationDispatchRecord>();
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminNotificationsOverviewDispatchInternalException(
      'NOTIFICATIONS.DISPATCH.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for notification dispatches.',
    );
  }

  seed(records: readonly NotificationDispatchRecord[]): void {
    this.dispatches.clear();
    for (const record of records) {
      this.dispatches.set(record.id, record);
    }
    this.seeded = true;
  }

  async findAllAsync(): Promise<NotificationDispatchRecord[]> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_notifications_dispatch_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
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
    return Array.from(this.dispatches.values());
  }

  async findByIdAsync(id: string): Promise<NotificationDispatchRecord | undefined> {
    const ds = this.assertReadableSource();
    if (ds) {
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
    return this.dispatches.get(id);
  }

  async saveAsync(record: NotificationDispatchRecord): Promise<NotificationDispatchRecord> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_notifications_dispatch_records (id, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, deleted_at = NULL, updated_at = NOW()`,
          [record.id, JSON.stringify(record)],
        );
        return record;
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
    this.dispatches.set(record.id, record);
    return record;
  }
}
