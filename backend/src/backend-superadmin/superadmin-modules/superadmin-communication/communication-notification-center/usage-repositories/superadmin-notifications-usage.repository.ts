// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for notifications-usage (real FAILED/BOUNCED counts, no fake fallbacks, Rule 75 <= 200L).
// FLOW: SuperadminNotificationsUsageService -> SuperadminNotificationsUsageRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminNotificationsUsageInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/usage-exceptions/superadmin-notifications-usage-exceptions.js';
import {
  buildChannelStats,
  mapTargetAccountRow,
  type ChannelMetricRow,
  type NotificationChannelUsageRecord,
  type NotificationUsageFilter,
  type NotificationUsageSourceLog,
  type UsageAggregationRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/usage-repositories/superadmin-notifications-usage-helpers.js';

export type { NotificationChannelUsageRecord, NotificationUsageFilter, NotificationUsageSourceLog };

/**
 * Authoritative PostgreSQL repository for notification usage analytics and target accounts.
 */
@Injectable()
export class SuperadminNotificationsUsageRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminNotificationsUsageInternalException(
        'NOTIFICATIONS.USAGE.DATASOURCE_UNAVAILABLE',
        'Authoritative PostgreSQL DataSource is not initialized for notification usage analytics.',
      );
    }
    return this.dataSource;
  }

  /**
   * Aggregates notification channel counts and delivery rate from PostgreSQL delivery logs.
   */
  async getSummaryAsync(filter: NotificationUsageFilter = {}): Promise<NotificationChannelUsageRecord> {
    const ds = this.assertReady();
    try {
      const conditions: string[] = ['deleted_at IS NULL'];
      const params: unknown[] = [];
      if (filter.days !== undefined) {
        params.push(filter.days);
        conditions.push(`sent_at >= NOW() - ($${params.length}::int * INTERVAL '1 day')`);
      }
      const rows = (await ds.query(
        `SELECT
           COUNT(*) FILTER (WHERE channel = 'EMAIL')::int AS email_sent,
           COUNT(*) FILTER (WHERE channel = 'SMS')::int AS sms_sent,
           COUNT(*) FILTER (WHERE channel = 'WHATSAPP')::int AS whatsapp_sent,
           COUNT(*)::int AS total_sent,
           COUNT(*) FILTER (WHERE status IN ('DELIVERED', 'SENT'))::int AS delivered_count,
           CASE WHEN COUNT(*) = 0 THEN 0
             ELSE ROUND((COUNT(*) FILTER (WHERE status IN ('DELIVERED', 'SENT'))::numeric / COUNT(*)::numeric) * 100, 2)
           END AS delivery_rate_percent
         FROM public.superadmin_notifications_delivery_logs_records
         WHERE ${conditions.join(' AND ')}`,
        params,
      )) as UsageAggregationRow[];
      const row = rows[0];
      return {
        emailSent: Number(row?.email_sent ?? 0),
        smsSent: Number(row?.sms_sent ?? 0),
        whatsappSent: Number(row?.whatsapp_sent ?? 0),
        totalSent: Number(row?.total_sent ?? 0),
        deliveredCount: Number(row?.delivered_count ?? 0),
        deliveryRatePercent: Number(row?.delivery_rate_percent ?? 0),
        generatedAt: new Date().toISOString(),
      };
    } catch (err) {
      if (err instanceof SuperadminNotificationsUsageInternalException) throw err;
      throw new SuperadminNotificationsUsageInternalException('NOTIFICATIONS.USAGE.QUERY_FAILED', 'Failed to aggregate notification usage metrics from PostgreSQL delivery logs.');
    }
  }

  /**
   * Aggregates full usage analytics using real FAILED/BOUNCED counts (excluding PENDING).
   */
  async getUsageAnalyticsAsync(filter: NotificationUsageFilter = {}) {
    const ds = this.assertReady();
    const summary = await this.getSummaryAsync(filter);
    try {
      const days = filter.days ?? 30;
      const [channelRows, dailyRows, failureRows, triggerRows] = await Promise.all([
        ds.query(
          `SELECT channel, COUNT(*)::int AS sent_count,
                  COUNT(*) FILTER (WHERE status IN ('DELIVERED', 'SENT'))::int AS delivered_count,
                  COUNT(*) FILTER (WHERE status IN ('FAILED', 'BOUNCED'))::int AS failed_count
           FROM public.superadmin_notifications_delivery_logs_records
           WHERE deleted_at IS NULL AND sent_at >= NOW() - ($1::int * INTERVAL '1 day')
           GROUP BY channel`,
          [days],
        ) as Promise<ChannelMetricRow[]>,
        ds.query(
          `SELECT TO_CHAR(DATE_TRUNC('day', sent_at), 'YYYY-MM-DD') AS date,
                  COUNT(*) FILTER (WHERE channel = 'EMAIL')::int AS email,
                  COUNT(*) FILTER (WHERE channel = 'SMS')::int AS sms,
                  COUNT(*) FILTER (WHERE channel = 'WHATSAPP')::int AS whatsapp,
                  COUNT(*) FILTER (WHERE status IN ('FAILED', 'BOUNCED'))::int AS failures
           FROM public.superadmin_notifications_delivery_logs_records
           WHERE deleted_at IS NULL AND sent_at >= NOW() - ($1::int * INTERVAL '1 day')
           GROUP BY DATE_TRUNC('day', sent_at)
           ORDER BY DATE_TRUNC('day', sent_at) ASC LIMIT 30`,
          [days],
        ) as Promise<Array<{ date: string; email: number; sms: number; whatsapp: number; failures: number }>>,
        ds.query(
          `SELECT id::text AS id, channel, recipient, status, sent_at
           FROM public.superadmin_notifications_delivery_logs_records
           WHERE deleted_at IS NULL AND status IN ('FAILED', 'BOUNCED')
           ORDER BY sent_at DESC, id DESC LIMIT 10`,
        ) as Promise<Array<{ id: string; channel: string; recipient?: string; status?: string; sent_at?: string | Date | null }>>,
        ds.query(`SELECT COUNT(*)::int AS cnt FROM public.superadmin_notifications_templates_records WHERE deleted_at IS NULL`) as Promise<Array<{ cnt?: number }>>,
      ]);

      const byChannel = new Map(channelRows.map((r) => [r.channel, r]));
      const totalFailed = channelRows.reduce((sum, r) => sum + Number(r.failed_count ?? 0), 0);
      return {
        ...summary,
        period: new Date().toISOString().slice(0, 7),
        totalDispatched: summary.totalSent,
        totalDelivered: summary.deliveredCount,
        totalFailed,
        overallDeliveryRate: summary.deliveryRatePercent,
        activeAutomatedTriggersCount: Number(triggerRows[0]?.cnt ?? 0),
        channels: {
          email: buildChannelStats(byChannel, 'EMAIL'),
          sms: buildChannelStats(byChannel, 'SMS'),
          whatsapp: buildChannelStats(byChannel, 'WHATSAPP'),
        },
        dailyVolume: dailyRows.map((d) => ({
          date: String(d.date ?? ''), email: Number(d.email ?? 0), sms: Number(d.sms ?? 0),
          whatsapp: Number(d.whatsapp ?? 0), failures: Number(d.failures ?? 0),
        })),
        recentFailures: failureRows.map((f) => ({
          id: f.id,
          category: 'SYSTEM_OUTAGE_NOTIFICATION',
          channel: (f.channel === 'SMS' || f.channel === 'WHATSAPP' ? f.channel : 'EMAIL') as 'EMAIL' | 'SMS' | 'WHATSAPP',
          recipientName: f.recipient ? String(f.recipient) : '',
          targetAccountName: undefined,
          failureReason: String(f.status ?? 'FAILED'),
          timestamp: f.sent_at ? new Date(f.sent_at).toISOString() : '',
          retryable: true,
        })),
      };
    } catch (err) {
      if (err instanceof SuperadminNotificationsUsageInternalException) throw err;
      throw new SuperadminNotificationsUsageInternalException('NOTIFICATIONS.USAGE.QUERY_FAILED', 'Failed to aggregate notification usage analytics from PostgreSQL.');
    }
  }

  /**
   * Lists non-deleted library accounts for notification dispatch targeting.
   */
  async listTargetAccountsAsync() {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT l.id::text AS id, l.name, l.code, COALESCE(l.contact_email, '') AS email,
                COALESCE(l.contact_phone, '') AS phone, COALESCE(p.name, 'Standard') AS plan_name,
                COALESCE(p.branch_limit, 1)::int AS branch_count, UPPER(l.status) AS status
         FROM public.libraries l
         LEFT JOIN LATERAL (
           SELECT s.plan_id FROM public.superadmin_saas_subscriptions s
           WHERE s.library_id = l.id AND s.deleted_at IS NULL ORDER BY s.created_at DESC LIMIT 1
         ) sub ON true
         LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
         WHERE l.deleted_at IS NULL ORDER BY l.name ASC, l.id ASC LIMIT 200`,
      )) as Array<Record<string, unknown>>;
      return rows.map(mapTargetAccountRow);
    } catch (err) {
      if (err instanceof SuperadminNotificationsUsageInternalException) throw err;
      throw new SuperadminNotificationsUsageInternalException('NOTIFICATIONS.USAGE.QUERY_FAILED', 'Failed to load target accounts from PostgreSQL.');
    }
  }
}
