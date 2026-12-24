// RESPONSIBILITY: Formats analytics-billing-reports overview snapshots into compact RAG markdown documents (Rule 117).
// FLOW: SuperadminAnalyticsBillingReportsQueryController -> SuperadminAnalyticsBillingReportsRagMapper -> markdown output

import type {
  BillingAnalyticsReportOverview,
  BillingReportsRagDocument,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-types/superadmin-analytics-billing-reports.types.js';

/**
 * Self-contained RAG markdown projection mapper for analytics-billing-reports.
 * Intent: Serialize billing analytics KPIs, plan breakdown, and counts into concise markdown for LLM/RAG consumers.
 * Edge Cases: Handles zero-revenue metrics cleanly; omits raw emails, phone numbers, and payment tokens.
 * Side Effects: None.
 * AI Notes: Zero external helper dependencies (Rule 117 Gate 13).
 */
function sanitizeMarkdownCell(value: string): string {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').replace(/[`*_#]/g, '').trim();
}

export class SuperadminAnalyticsBillingReportsRagMapper {
  /**
   * @description Converts a billing analytics overview snapshot into markdown text.
   * @param report - Computed billing analytics report snapshot.
   * @returns Structured RAG document wrapper containing markdown text.
   */
  static toRagDocument(report: BillingAnalyticsReportOverview): BillingReportsRagDocument {
    const lines = [
      '# Superadmin Billing Analytics Report',
      `- **MRR (INR):** ${report.mrrInr} (\`${report.paidMinor}\` minor units ${report.currency})`,
      `- **ARR (INR):** ${report.arrInr}`,
      `- **Total Billed Minor:** \`${report.totalMinor}\` ${report.currency}`,
      `- **Collection Efficiency:** ${report.collectionEfficiencyPercent}%`,
      `- **Pending Invoices:** ${report.kpis.pendingInvoicesCount} (\`${report.kpis.pendingAmountMinor}\` minor units)`,
      `- **Failed Payments:** ${report.kpis.failedPaymentsCount} (\`${report.kpis.failedAmountMinor}\` minor units)`,
      `- **Refunds / Credit Notes:** ${report.kpis.refundsCount} (\`${report.kpis.refundAmountMinor}\` minor units)`,
      `- **Matching Invoice Records:** ${report.totalCount} (showing ${report.items.length}, page ${report.page ?? 1} of ${report.totalPages ?? 1})`,
      `- **Generated At:** ${report.generatedAt}`,
    ];

    if (report.kpis.planWiseIncome.length > 0) {
      lines.push('', '## Plan-Wise Income');
      for (const item of report.kpis.planWiseIncome) {
        lines.push(`- **${sanitizeMarkdownCell(item.planName)}:** \`${item.revenueMinor}\` minor (${item.subscriberCount} subscribers, ${item.percentage}%)`);
      }
    }

    return {
      format: 'rag',
      module: 'superadmin-analytics-billing-reports',
      document: lines.join('\n'),
    };
  }
}
