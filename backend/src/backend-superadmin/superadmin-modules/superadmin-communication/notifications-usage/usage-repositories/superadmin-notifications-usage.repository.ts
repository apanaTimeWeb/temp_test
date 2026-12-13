// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for notifications-usage: aggregates real delivery logs from public.superadmin_notifications_delivery_logs_records.
// FLOW: SuperadminNotificationsUsageService -> SuperadminNotificationsUsageRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminNotificationsUsageInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/notifications-usage/usage-exceptions/superadmin-notifications-usage-exceptions.js';

export interface NotificationChannelUsageRecord {
  readonly emailSent: number;
  readonly smsSent: number;
  readonly whatsappSent: number;
  readonly totalSent: number;
  readonly deliveredCount: number;
  readonly deliveryRatePercent: number;
  readonly generatedAt: string;
}

export interface NotificationUsageSourceLog {
  readonly channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
  readonly status: 'DELIVERED' | 'SENT' | 'PENDING' | 'FAILED' | 'BOUNCED';
  readonly sentAt: string;
}

export interface NotificationUsageFilter {
  readonly days?: number;
}

interface UsageAggregationRow {
  readonly email_sent: string | number;
  readonly sms_sent: string | number;
  readonly whatsapp_sent: string | number;
  readonly total_sent: string | number;
  readonly delivered_count: string | number;
  readonly delivery_rate_percent: string | number | null;
}

/**
 * superadmin-notifications-usage.repository implementation.
 */
@Injectable()
export class SuperadminNotificationsUsageRepository {
  private seededLogs: NotificationUsageSourceLog[] = [];
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminNotificationsUsageInternalException(
      'NOTIFICATIONS.USAGE.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for notification usage analytics.',
    );
  }

  /**
   * @description Seeds notification delivery log samples strictly for offline unit test harnesses.
   */
  seed(items: readonly NotificationUsageSourceLog[]): void {
    this.seededLogs = [...items];
    this.seeded = true;
  }

  /**
   * @description Aggregates notification channel counts and delivery rate from PostgreSQL delivery logs.
   */
  async getSummaryAsync(filter: NotificationUsageFilter = {}): Promise<NotificationChannelUsageRecord> {
    const ds = this.assertReadableSource();

    if (ds) {
      try {
        const conditions: string[] = ['deleted_at IS NULL'];
        const params: unknown[] = [];

        if (filter.days !== undefined) {
          params.push(filter.days);
          conditions.push(`sent_at >= NOW() - ($${params.length}::int * INTERVAL '1 day')`);
        }

        const whereClause = `WHERE ${conditions.join(' AND ')}`;
        const rows = (await ds.query(
          `SELECT
             COUNT(*) FILTER (WHERE channel = 'EMAIL')::int AS email_sent,
             COUNT(*) FILTER (WHERE channel = 'SMS')::int AS sms_sent,
             COUNT(*) FILTER (WHERE channel = 'WHATSAPP')::int AS whatsapp_sent,
             COUNT(*)::int AS total_sent,
             COUNT(*) FILTER (WHERE status IN ('DELIVERED', 'SENT'))::int AS delivered_count,
             CASE
               WHEN COUNT(*) = 0 THEN 0
               ELSE ROUND((COUNT(*) FILTER (WHERE status IN ('DELIVERED', 'SENT'))::numeric / COUNT(*)::numeric) * 100, 2)
             END AS delivery_rate_percent
           FROM public.superadmin_notifications_delivery_logs_records
           ${whereClause}`,
          params,
        )) as UsageAggregationRow[];

        const row = rows[0];
        if (!row) {
          return {
            emailSent: 0,
            smsSent: 0,
            whatsappSent: 0,
            totalSent: 0,
            deliveredCount: 0,
            deliveryRatePercent: 0,
            generatedAt: new Date().toISOString(),
          };
        }

        return {
          emailSent: Number(row.email_sent ?? 0),
          smsSent: Number(row.sms_sent ?? 0),
          whatsappSent: Number(row.whatsapp_sent ?? 0),
          totalSent: Number(row.total_sent ?? 0),
          deliveredCount: Number(row.delivered_count ?? 0),
          deliveryRatePercent: Number(row.delivery_rate_percent ?? 0),
          generatedAt: new Date().toISOString(),
        };
      } catch (err) {
        if (err instanceof SuperadminNotificationsUsageInternalException) {
          throw err;
        }
        throw new SuperadminNotificationsUsageInternalException(
          'NOTIFICATIONS.USAGE.QUERY_FAILED',
          'Failed to aggregate notification usage metrics from PostgreSQL delivery logs.',
        );
      }
    }

    const cutoffMs = filter.days !== undefined ? Date.now() - filter.days * 24 * 60 * 60 * 1000 : null;
    const filtered = this.seededLogs.filter((item) => {
      if (cutoffMs === null) return true;
      const sentMs = Date.parse(item.sentAt);
      return Number.isFinite(sentMs) && sentMs >= cutoffMs;
    });

    const emailSent = filtered.filter((item) => item.channel === 'EMAIL').length;
    const smsSent = filtered.filter((item) => item.channel === 'SMS').length;
    const whatsappSent = filtered.filter((item) => item.channel === 'WHATSAPP').length;
    const totalSent = filtered.length;
    const deliveredCount = filtered.filter((item) => item.status === 'DELIVERED' || item.status === 'SENT').length;
    const deliveryRatePercent = totalSent === 0 ? 0 : Math.round((deliveredCount / totalSent) * 10000) / 100;

    return {
      emailSent,
      smsSent,
      whatsappSent,
      totalSent,
      deliveredCount,
      deliveryRatePercent,
      generatedAt: new Date().toISOString(),
    };
  }
}
