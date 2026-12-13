// RESPONSIBILITY: Formats analytics-platform-reports overview snapshots into compact RAG markdown documents (Rule 117).
// FLOW: SuperadminAnalyticsPlatformReportsController -> SuperadminAnalyticsPlatformReportsRagMapper -> markdown output

import type { PlatformAnalyticsReportOverview } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-services/superadmin-analytics-platform-reports.service.js';

export interface PlatformReportsRagDocument {
  readonly format: 'rag';
  readonly module: 'superadmin-analytics-platform-reports';
  readonly document: string;
}

/**
 * Self-contained RAG markdown projection mapper for analytics-platform-reports.
 * Intent: Serialize platform lifecycle metrics into concise markdown for LLM/RAG consumers.
 * Edge Cases: Handles zero-library counts cleanly.
 * Side Effects: None.
 * AI Notes: Zero external helper dependencies (Rule 117 Gate 13).
 */
export class SuperadminAnalyticsPlatformReportsRagMapper {
  /**
   * @description Converts a platform analytics overview snapshot into markdown text.
   * @param report - Computed platform analytics report snapshot.
   * @returns Structured RAG document wrapper containing markdown text.
   */
  static toRagDocument(report: PlatformAnalyticsReportOverview): PlatformReportsRagDocument {
    const document = [
      '# Superadmin Platform Analytics Report',
      `- **Active Libraries:** ${report.activeLibraries}`,
      `- **Net Retention:** ${report.netRetentionPercent}%`,
      `- **Churn Rate:** ${report.churnRatePercent}%`,
      `- **Generated At:** ${report.generatedAt}`,
    ].join('\n');

    return {
      format: 'rag',
      module: 'superadmin-analytics-platform-reports',
      document,
    };
  }
}
