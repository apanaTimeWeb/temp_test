// RESPONSIBILITY: Formats analytics-billing-reports overview snapshots into compact RAG markdown documents (Rule 117).
// FLOW: SuperadminAnalyticsBillingReportsController -> SuperadminAnalyticsBillingReportsRagMapper -> markdown output

import type { BillingAnalyticsReportOverview } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-services/superadmin-analytics-billing-reports.service.js';

export interface BillingReportsRagDocument {
  readonly format: 'rag';
  readonly module: 'superadmin-analytics-billing-reports';
  readonly document: string;
}

/**
 * Self-contained RAG markdown projection mapper for analytics-billing-reports.
 * Intent: Serialize billing analytics metrics into concise markdown for LLM/RAG consumers.
 * Edge Cases: Handles zero-revenue metrics cleanly.
 * Side Effects: None.
 * AI Notes: Zero external helper dependencies (Rule 117 Gate 13).
 */
export class SuperadminAnalyticsBillingReportsRagMapper {
  /**
   * @description Converts a billing analytics overview snapshot into markdown text.
   * @param report - Computed billing analytics report snapshot.
   * @returns Structured RAG document wrapper containing markdown text.
   */
  static toRagDocument(report: BillingAnalyticsReportOverview): BillingReportsRagDocument {
    const document = [
      '# Superadmin Billing Analytics Report',
      `- **MRR (INR):** ${report.mrrInr} (\`${report.paidMinor}\` minor units ${report.currency})`,
      `- **ARR (INR):** ${report.arrInr}`,
      `- **Total Billed Minor:** \`${report.totalMinor}\` ${report.currency}`,
      `- **Collection Efficiency:** ${report.collectionEfficiencyPercent}%`,
      `- **Generated At:** ${report.generatedAt}`,
    ].join('\n');

    return {
      format: 'rag',
      module: 'superadmin-analytics-billing-reports',
      document,
    };
  }
}
