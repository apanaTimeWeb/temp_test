// RESPONSIBILITY: Projects usage analytics report metrics into PII-free compact markdown for ?format=rag consumers (Rule 117).
// FLOW: SuperadminAnalyticsUsageReportsQueryController -> SuperadminAnalyticsUsageReportsRagMapper

import { SUPERADMIN_ANALYTICS_USAGE_REPORTS_MODULE_NAME } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';

import type { UsageReportOverviewResult } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-types/superadmin-analytics-usage-reports-types.js';

export interface UsageReportsRagDocument {
  readonly format: 'rag';
  readonly module: typeof SUPERADMIN_ANALYTICS_USAGE_REPORTS_MODULE_NAME;
  readonly document: string;
}

/**
 * Self-contained PII-free RAG markdown projection mapper for analytics-usage-reports.
 * Intent: Serialize aggregate resource/usage metrics without exposing tenant owner email addresses.
 */
export class SuperadminAnalyticsUsageReportsRagMapper {
  static toRagDocument(report: UsageReportOverviewResult): UsageReportsRagDocument {
    const lines = [
      '# Superadmin Usage Analytics Report',
      `- **Total API / Audit Calls (Window)**: ${report.totalApiCalls30d}`,
      `- **Total Database Storage Used (GB)**: ${report.totalStorageUsedGb}`,
      `- **Storage Quota (GB)**: ${report.kpis.storageQuotaGb}`,
      `- **Active Branches**: ${report.kpis.activeBranches}`,
      `- **Plan Member Capacity**: ${report.kpis.totalMembers}`,
      `- **Plan Staff Capacity**: ${report.kpis.totalStaff}`,
      `- **Matched Libraries**: ${report.totalCount}`,
      `- **Generated At (UTC)**: ${report.generatedAt}`,
    ];

    return {
      format: 'rag',
      module: SUPERADMIN_ANALYTICS_USAGE_REPORTS_MODULE_NAME,
      document: lines.join('\n'),
    };
  }
}
