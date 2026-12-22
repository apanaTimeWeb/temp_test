// RESPONSIBILITY: Maps raw PostgreSQL usage analytics rows into typed domain DTOs without fabricating missing timestamps (Rule 7, Rule 89).
// FLOW: analytics repository raw rows -> superadmin-analytics-usage-reports.mapper.ts -> UsageAnalyticsAggregateResult

import { SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';
import {
  bytesToGigabytes,
  normalizeUsagePaymentStatus,
  normalizeUsageStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-domain/superadmin-analytics-usage-reports-calculations.domain.js';

import type {
  UsageItemRow,
  UsageKpiRow,
  UsageMetricsRawResult,
  UsageReportKpis,
  UsageReportTableRecord,
  UsageTrendPoint,
  UsageTrendRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-types/superadmin-analytics-usage-reports-types.js';

function toIsoOrEmpty(value?: string | Date | null): string {
  if (!value) return '';
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString();
}

export function mapUsageKpis(row: UsageKpiRow = {}, raw: UsageMetricsRawResult): UsageReportKpis {
  const storageUsedGb = bytesToGigabytes(raw.databaseBytes, 3);
  const storageQuotaBytes = Number(row.storage_quota_bytes ?? 0);
  const storageQuotaGb =
    storageQuotaBytes > 0
      ? bytesToGigabytes(storageQuotaBytes, 2)
      : SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.DEFAULT_STORAGE_QUOTA_GB;
  const apiQuotaLimit = Math.max(SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.MIN_API_QUOTA_LIMIT, raw.totalApiCalls30d);

  return {
    totalMembers: Number(row.total_members_cap ?? 0),
    totalStaff: Number(row.total_staff_cap ?? 0),
    activeBranches: Number(row.active_branches ?? 0),
    storageUsedGb,
    storageQuotaGb,
    apiCallsCount: raw.totalApiCalls30d,
    smsConsumed: Number(row.sms_cap ?? 0),
    whatsappConsumed: Number(row.whatsapp_cap ?? 0),
    consumptionBreakdown: [
      {
        label: 'PostgreSQL Storage',
        used: storageUsedGb,
        limit: storageQuotaGb,
        unit: 'GB',
        percentage: storageQuotaGb > 0 ? Math.min(100, Math.round((storageUsedGb / storageQuotaGb) * 1000) / 10) : 0,
      },
      {
        label: 'API & Audit Events',
        used: raw.totalApiCalls30d,
        limit: apiQuotaLimit,
        unit: 'calls',
        percentage: Math.min(100, Math.round((raw.totalApiCalls30d / apiQuotaLimit) * 1000) / 10),
      },
    ],
  };
}

export function mapUsageTrends(rows: readonly UsageTrendRow[], storageUsedGb: number): UsageTrendPoint[] {
  return rows.map((t) => ({
    period: String(t.period ?? ''),
    apiCalls: Number(t.api_calls ?? 0),
    storageGb: storageUsedGb,
    messagingCount: Number(t.messaging_count ?? 0),
  }));
}

export function mapUsageItemRows(rows: readonly UsageItemRow[]): UsageReportTableRecord[] {
  return rows.map((row) => ({
    id: String(row.id),
    libraryCode: String(row.code ?? ''),
    libraryName: String(row.name ?? 'Unnamed Library'),
    branchName: row.branch_name ? String(row.branch_name) : 'HQ',
    plan: String(row.plan_name ?? 'Standard'),
    status: normalizeUsageStatus(row.status),
    paymentStatus: normalizeUsagePaymentStatus(row.payment_status),
    adminName: String(row.owner_name ?? 'Platform Owner'),
    adminEmail: String(row.contact_email ?? ''),
    membersCount: Number(row.member_limit ?? 0),
    staffCount: Number(row.staff_limit ?? 0),
    storageMb: Math.round(Number(row.storage_limit_bytes ?? 0) / (1024 * 1024)),
    apiCalls: Number(row.api_calls ?? 0),
    smsCount: Number(row.sms_credits ?? 0),
    whatsappCount: Number(row.whatsapp_credits ?? 0),
    lastActiveDate: toIsoOrEmpty(row.last_active_at),
  }));
}
