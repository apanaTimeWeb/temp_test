// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for notifications-delivery-logs.
// FLOW: SuperadminNotificationsDeliveryLogsService -> SuperadminNotificationsDeliveryLogsRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminNotificationsDeliveryLogsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-exceptions/superadmin-notifications-delivery-logs-exceptions.js';

export interface NotificationDeliveryLogEntityRecord {
  readonly id: string;
  readonly channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
  readonly recipient: string;
  readonly status: 'DELIVERED' | 'SENT' | 'PENDING' | 'FAILED' | 'BOUNCED';
  readonly sentAt: string;
}

export interface NotificationDeliveryLogFilter {
  readonly channel?: string;
  readonly status?: string;
  readonly page?: number;
  readonly limit?: number;
}

interface DeliveryLogRow {
  readonly id: string;
  readonly channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
  readonly recipient: string;
  readonly status: 'DELIVERED' | 'SENT' | 'PENDING' | 'FAILED' | 'BOUNCED';
  readonly sent_at: Date | string;
}

/**
 * superadmin-notifications-delivery-logs.repository implementation.
 */
@Injectable()
export class SuperadminNotificationsDeliveryLogsRepository {
  private logs: NotificationDeliveryLogEntityRecord[] = [];
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminNotificationsDeliveryLogsInternalException(
      'NOTIFICATIONS.DELIVERY_LOGS.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for notification delivery logs.',
    );
  }

  /**
   * @description Seeds delivery logs strictly for offline unit test harnesses.
   */
  seed(items: readonly NotificationDeliveryLogEntityRecord[]): void {
    this.logs = [...items];
    this.seeded = true;
  }

  /**
   * @description Queries delivery logs from PostgreSQL with optional channel/status filtering and pagination.
   */
  async findByFilterAsync(
    filter: NotificationDeliveryLogFilter = {},
  ): Promise<{ readonly items: NotificationDeliveryLogEntityRecord[]; readonly total: number }> {
    const ds = this.assertReadableSource();
    const page = Math.max(1, filter.page ?? 1);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
    const offset = (page - 1) * limit;

    if (ds) {
      try {
        const conditions: string[] = ['deleted_at IS NULL'];
        const params: unknown[] = [];

        if (filter.channel && filter.channel !== 'ALL') {
          params.push(filter.channel);
          conditions.push(`channel = $${params.length}`);
        }
        if (filter.status) {
          params.push(filter.status);
          conditions.push(`status = $${params.length}`);
        }

        const whereClause = `WHERE ${conditions.join(' AND ')}`;
        const countRows = (await ds.query(
          `SELECT COUNT(*)::bigint AS total FROM public.superadmin_notifications_delivery_logs_records ${whereClause}`,
          params,
        )) as ReadonlyArray<{ total: string | number }>;
        const total = Number(countRows[0]?.total ?? 0);

        const rows = (await ds.query(
          `SELECT id, channel, recipient, status, sent_at
           FROM public.superadmin_notifications_delivery_logs_records
           ${whereClause}
           ORDER BY sent_at DESC
           LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset],
        )) as DeliveryLogRow[];

        return {
          items: rows.map((row) => ({
            id: String(row.id),
            channel: row.channel,
            recipient: String(row.recipient),
            status: row.status,
            sentAt: row.sent_at instanceof Date ? row.sent_at.toISOString() : String(row.sent_at),
          })),
          total,
        };
      } catch (error) {
        if (error instanceof SuperadminNotificationsDeliveryLogsInternalException) {
          throw error;
        }
        throw new SuperadminNotificationsDeliveryLogsInternalException(
          'NOTIFICATIONS.DELIVERY_LOGS.QUERY_FAILED',
          'Failed to query notification delivery logs from PostgreSQL.',
        );
      }
    }

    const filtered = this.logs.filter((item) => {
      if (filter.channel && filter.channel !== 'ALL' && item.channel !== filter.channel) return false;
      if (filter.status && item.status !== filter.status) return false;
      return true;
    });
    return {
      items: filtered.slice(offset, offset + limit),
      total: filtered.length,
    };
  }
}
