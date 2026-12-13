// RESPONSIBILITY: Projects usage analytics report metrics into compact markdown for ?format=rag consumers.
// FLOW: SuperadminAnalyticsUsageReportsController -> SuperadminAnalyticsUsageReportsRagMapper.toRagDocument

import type { SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-usage-report-overview-response.dto.js';

/**
 * Formats superadmin usage analytics report metrics as compact markdown for RAG/LLM consumption.
 */
export class SuperadminAnalyticsUsageReportsRagMapper {
  /**
   * Converts an overview DTO into a concise markdown document.
   */
  static toRagDocument(report: SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto): string {
    return [
      '# Superadmin Usage Analytics Report',
      `- **Total API / Audit Calls (Window)**: ${report.totalApiCalls30d}`,
      `- **Total Database Storage Used (GB)**: ${report.totalStorageUsedGb}`,
      `- **Generated At (UTC)**: ${report.generatedAt}`,
    ].join('\n');
  }
}
