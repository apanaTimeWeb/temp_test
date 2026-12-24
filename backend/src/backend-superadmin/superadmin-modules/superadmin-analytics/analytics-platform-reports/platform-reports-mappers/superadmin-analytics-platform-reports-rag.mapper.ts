// RESPONSIBILITY: Formats analytics-platform-reports overview snapshots into compact RAG markdown documents (Rule 117).
// FLOW: SuperadminAnalyticsPlatformReportsQueryController -> SuperadminAnalyticsPlatformReportsRagMapper -> markdown output

import type {
  PlatformAnalyticsReportOverview,
  PlatformReportsRagDocument,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-types/superadmin-analytics-platform-reports.types.js';

/**
 * Self-contained RAG markdown projection mapper for analytics-platform-reports.
 * Edge Cases: Handles zero-library counts cleanly; strictly omits contact_email / PII from markdown output.
 * AI Notes: Zero external helper dependencies (Rule 117 Gate 13).
 */
export class SuperadminAnalyticsPlatformReportsRagMapper {
  /**
   * @description Converts a platform analytics overview snapshot into markdown text without PII.
   * @param report - Computed platform analytics report snapshot.
   * @returns Structured RAG document wrapper containing markdown text.
   */
  static toRagDocument(report: PlatformAnalyticsReportOverview): PlatformReportsRagDocument {
    const lines = [
      '# Superadmin Platform Analytics Report',
      `- **Total Libraries:** ${report.kpis.totalLibraries}`,
      `- **Total Branches:** ${report.kpis.totalBranches}`,
      `- **Active Libraries:** ${report.activeLibraries} (${report.kpis.activeAccountsRate}%)`,
      `- **Net Retention:** ${report.netRetentionPercent}%`,
      `- **Churn Rate:** ${report.churnRatePercent}%`,
      `- **Growth Rate:** ${report.kpis.growthRate}%`,
      `- **Matching Records:** ${report.totalCount} (showing ${report.items.length}, page ${report.page ?? 1} of ${report.totalPages ?? 1})`,
      `- **Generated At:** ${report.generatedAt}`,
    ];

    if (report.statusDistribution.length > 0) {
      lines.push('', '## Status Distribution');
      for (const s of report.statusDistribution) {
        lines.push(`- **${s.status}:** ${s.count} (${s.percentage}%)`);
      }
    }

    return {
      format: 'rag',
      module: 'superadmin-analytics-platform-reports',
      document: lines.join('\n'),
    };
  }
}
