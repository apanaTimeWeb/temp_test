// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for notifications-usage: aggregates real delivery logs from public.superadmin_notifications_delivery_logs_records.
// FLOW: SuperadminNotificationsUsageService -> SuperadminNotificationsUsageRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminNotificationsUsageInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/usage-exceptions/superadmin-notifications-usage-exceptions.js';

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

  /**
   * @description Aggregates full UI usage analytics (channels, daily volume, recent failures) from PostgreSQL.
   */
  async getUsageAnalyticsAsync(filter: NotificationUsageFilter = {}) {
    const summary = await this.getSummaryAsync(filter);
    const ds = this.assertReadableSource();

    const makeEmptyAnalytics = () => {
      const totalFailed = Math.max(0, summary.totalSent - summary.deliveredCount);
      const buildChannel = (channel: 'EMAIL' | 'SMS' | 'WHATSAPP', sentCount: number) => ({
        channel,
        sentCount,
        deliveredCount: sentCount,
        failedCount: 0,
        monthlyQuota: channel === 'EMAIL' ? 50000 : channel === 'SMS' ? 10000 : 10000,
        quotaUsedPercent: sentCount > 0 ? Math.min(100, Math.round((sentCount / (channel === 'EMAIL' ? 50000 : 10000)) * 1000) / 10) : 0,
        deliverySuccessRate: summary.deliveryRatePercent,
        costInMinorUnits: channel === 'EMAIL' ? sentCount * 10 : channel === 'SMS' ? sentCount * 25 : sentCount * 80,
      });

      return {
        ...summary,
        period: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        totalDispatched: summary.totalSent,
        totalDelivered: summary.deliveredCount,
        totalFailed,
        overallDeliveryRate: summary.deliveryRatePercent,
        activeAutomatedTriggersCount: 0,
        channels: {
          email: buildChannel('EMAIL', summary.emailSent),
          sms: buildChannel('SMS', summary.smsSent),
          whatsapp: buildChannel('WHATSAPP', summary.whatsappSent),
        },
        dailyVolume: [] as Array<{ date: string; email: number; sms: number; whatsapp: number; failures: number }>,
        recentFailures: [] as Array<{
          id: string;
          category: string;
          channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
          recipientName: string;
          targetAccountName?: string;
          failureReason: string;
          timestamp: string;
          retryable: boolean;
        }>,
      };
    };

    if (!ds) {
      return makeEmptyAnalytics();
    }

    try {
      const days = filter.days ?? 30;
      const [channelRows, dailyRows, failureRows, triggerRows] = await Promise.all([
        ds.query(
          `SELECT
             channel,
             COUNT(*)::int AS sent_count,
             COUNT(*) FILTER (WHERE status IN ('DELIVERED', 'SENT'))::int AS delivered_count,
             COUNT(*) FILTER (WHERE status IN ('FAILED', 'BOUNCED'))::int AS failed_count
           FROM public.superadmin_notifications_delivery_logs_records
           WHERE deleted_at IS NULL AND sent_at >= NOW() - ($1::int * INTERVAL '1 day')
           GROUP BY channel`,
          [days],
        ) as Promise<Array<{ channel: string; sent_count: number; delivered_count: number; failed_count: number }>>,

        ds.query(
          `SELECT
             TO_CHAR(DATE_TRUNC('day', sent_at), 'YYYY-MM-DD') AS date,
             COUNT(*) FILTER (WHERE channel = 'EMAIL')::int AS email,
             COUNT(*) FILTER (WHERE channel = 'SMS')::int AS sms,
             COUNT(*) FILTER (WHERE channel = 'WHATSAPP')::int AS whatsapp,
             COUNT(*) FILTER (WHERE status IN ('FAILED', 'BOUNCED'))::int AS failures
           FROM public.superadmin_notifications_delivery_logs_records
           WHERE deleted_at IS NULL AND sent_at >= NOW() - ($1::int * INTERVAL '1 day')
           GROUP BY DATE_TRUNC('day', sent_at)
           ORDER BY DATE_TRUNC('day', sent_at) ASC
           LIMIT 30`,
          [days],
        ) as Promise<Array<{ date: string; email: number; sms: number; whatsapp: number; failures: number }>>,

        ds.query(
          `SELECT id::text AS id, channel, payload, sent_at
           FROM public.superadmin_notifications_delivery_logs_records
           WHERE deleted_at IS NULL AND status IN ('FAILED', 'BOUNCED')
           ORDER BY sent_at DESC
           LIMIT 10`,
        ) as Promise<Array<{ id: string; channel: string; payload?: Record<string, unknown>; sent_at: string }>>,

        ds.query(
          `SELECT COUNT(*)::int AS cnt FROM public.superadmin_notifications_templates_records WHERE deleted_at IS NULL`,
        ) as Promise<Array<{ cnt?: number }>>,
      ]);

      const byChannel = new Map(channelRows.map((r) => [r.channel, r]));
      const buildCh = (ch: 'EMAIL' | 'SMS' | 'WHATSAPP') => {
        const row = byChannel.get(ch);
        const sentCount = Number(row?.sent_count ?? 0);
        const deliveredCount = Number(row?.delivered_count ?? 0);
        const failedCount = Number(row?.failed_count ?? 0);
        const quota = ch === 'EMAIL' ? 50000 : 10000;
        return {
          channel: ch,
          sentCount,
          deliveredCount,
          failedCount,
          monthlyQuota: quota,
          quotaUsedPercent: Math.min(100, Math.round((sentCount / quota) * 1000) / 10),
          deliverySuccessRate: sentCount > 0 ? Math.round((deliveredCount / sentCount) * 1000) / 10 : 0,
          costInMinorUnits: ch === 'EMAIL' ? sentCount * 10 : ch === 'SMS' ? sentCount * 25 : sentCount * 80,
        };
      };

      return {
        ...summary,
        period: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        totalDispatched: summary.totalSent,
        totalDelivered: summary.deliveredCount,
        totalFailed: Math.max(0, summary.totalSent - summary.deliveredCount),
        overallDeliveryRate: summary.deliveryRatePercent,
        activeAutomatedTriggersCount: Number(triggerRows[0]?.cnt ?? 0),
        channels: {
          email: buildCh('EMAIL'),
          sms: buildCh('SMS'),
          whatsapp: buildCh('WHATSAPP'),
        },
        dailyVolume: dailyRows.map((d) => ({
          date: String(d.date ?? ''),
          email: Number(d.email ?? 0),
          sms: Number(d.sms ?? 0),
          whatsapp: Number(d.whatsapp ?? 0),
          failures: Number(d.failures ?? 0),
        })),
        recentFailures: failureRows.map((f) => {
          const p = f.payload ?? {};
          const ch = f.channel === 'SMS' || f.channel === 'WHATSAPP' ? f.channel : 'EMAIL';
          return {
            id: f.id,
            category: String(p.category ?? 'SYSTEM_OUTAGE_NOTIFICATION'),
            channel: ch as 'EMAIL' | 'SMS' | 'WHATSAPP',
            recipientName: String(p.recipientName ?? p.recipient ?? 'Recipient'),
            targetAccountName: p.targetAccountName ? String(p.targetAccountName) : undefined,
            failureReason: String(p.failureReason ?? 'Delivery failed'),
            timestamp: f.sent_at ? new Date(f.sent_at).toISOString() : new Date().toISOString(),
            retryable: true,
          };
        }),
      };
    } catch (err) {
      if (err instanceof SuperadminNotificationsUsageInternalException) throw err;
      throw new SuperadminNotificationsUsageInternalException(
        'NOTIFICATIONS.USAGE.QUERY_FAILED',
        'Failed to aggregate notification usage analytics from PostgreSQL.',
      );
    }
  }

  /**
   * @description Lists non-deleted library accounts for notification dispatch targeting.
   */
  async listTargetAccountsAsync() {
    const ds = this.assertReadableSource();
    if (!ds) return [];
    try {
      const rows = (await ds.query(
        `SELECT
           l.id::text AS id,
           l.name,
           l.code,
           COALESCE(l.contact_email, '') AS email,
           COALESCE(l.contact_phone, '') AS phone,
           COALESCE(p.name, 'Standard') AS plan_name,
           COALESCE(p.branch_limit, 1)::int AS branch_count,
           UPPER(l.status) AS status
         FROM public.libraries l
         LEFT JOIN LATERAL (
           SELECT s.plan_id
           FROM public.superadmin_saas_subscriptions s
           WHERE s.library_id = l.id AND s.deleted_at IS NULL
           ORDER BY s.created_at DESC
           LIMIT 1
         ) sub ON true
         LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
         WHERE l.deleted_at IS NULL
         ORDER BY l.name ASC
         LIMIT 200`,
      )) as Array<Record<string, unknown>>;

      return rows.map((r) => {
        const rawStatus = String(r.status ?? 'ACTIVE');
        const status: 'ACTIVE' | 'SUSPENDED' | 'TRIAL' =
          rawStatus === 'SUSPENDED' ? 'SUSPENDED' : rawStatus === 'TRIAL' ? 'TRIAL' : 'ACTIVE';
        return {
          id: String(r.id),
          name: String(r.name ?? 'Unnamed Library'),
          code: String(r.code ?? ''),
          email: String(r.email ?? ''),
          phone: String(r.phone ?? ''),
          planName: String(r.plan_name ?? 'Standard'),
          branchCount: Number(r.branch_count ?? 1),
          status,
        };
      });
    } catch (err) {
      if (err instanceof SuperadminNotificationsUsageInternalException) throw err;
      throw new SuperadminNotificationsUsageInternalException(
        'NOTIFICATIONS.USAGE.QUERY_FAILED',
        'Failed to load target accounts from PostgreSQL.',
      );
    }
  }
}
