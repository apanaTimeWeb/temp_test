// RESPONSIBILITY: Shared types and channel/analytics builders for notifications-usage (accurate failed counts, zero fake fallbacks).
// FLOW: SuperadminNotificationsUsageRepository -> usage-helpers.ts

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

export interface UsageAggregationRow {
  readonly email_sent: string | number;
  readonly sms_sent: string | number;
  readonly whatsapp_sent: string | number;
  readonly total_sent: string | number;
  readonly delivered_count: string | number;
  readonly delivery_rate_percent: string | number | null;
}

export interface ChannelMetricRow {
  readonly channel: string;
  readonly sent_count: number;
  readonly delivered_count: number;
  readonly failed_count: number;
}

export function roundOneDecimal(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
}

export function buildChannelStats(
  byChannel: ReadonlyMap<string, ChannelMetricRow>,
  ch: 'EMAIL' | 'SMS' | 'WHATSAPP',
) {
  const row = byChannel.get(ch);
  const sentCount = Number(row?.sent_count ?? 0);
  const deliveredCount = Number(row?.delivered_count ?? 0);
  const failedCount = Number(row?.failed_count ?? 0);
  const monthlyQuota = ch === 'EMAIL' ? 50000 : 10000;
  const unitCostMinor = ch === 'EMAIL' ? 10 : ch === 'SMS' ? 25 : 80;
  return {
    channel: ch,
    sentCount,
    deliveredCount,
    failedCount,
    monthlyQuota,
    quotaUsedPercent: Math.min(100, roundOneDecimal(sentCount, monthlyQuota)),
    deliverySuccessRate: roundOneDecimal(deliveredCount, sentCount),
    costInMinorUnits: sentCount * unitCostMinor,
  };
}

export function mapTargetAccountRow(r: Record<string, unknown>) {
  const rawStatus = String(r.status ?? 'ACTIVE');
  const status: 'ACTIVE' | 'SUSPENDED' | 'TRIAL' =
    rawStatus === 'SUSPENDED' ? 'SUSPENDED' : rawStatus === 'TRIAL' ? 'TRIAL' : 'ACTIVE';
  return {
    id: String(r.id),
    name: r.name ? String(r.name) : '',
    code: String(r.code ?? ''),
    email: String(r.email ?? ''),
    phone: String(r.phone ?? ''),
    planName: String(r.plan_name ?? 'Standard'),
    branchCount: Number(r.branch_count ?? 1),
    status,
  };
}
