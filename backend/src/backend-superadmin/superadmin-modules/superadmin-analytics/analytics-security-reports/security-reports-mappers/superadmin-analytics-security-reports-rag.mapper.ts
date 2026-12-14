// RESPONSIBILITY: Formats analytics-security-reports overview snapshots into compact RAG markdown documents (Rule 117).
// FLOW: SuperadminAnalyticsSecurityReportsController -> SuperadminAnalyticsSecurityReportsRagMapper -> markdown output

import type { SecurityAnalyticsReportOverview } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-services/superadmin-analytics-security-reports.service.js';

export interface SecurityReportsRagDocument {
  readonly format: 'rag';
  readonly module: 'superadmin-analytics-security-reports';
  readonly document: string;
}

/**
 * Self-contained RAG markdown projection mapper for analytics-security-reports.
 * Intent: Serialize security posture metrics into concise markdown for LLM/RAG consumers.
 * Edge Cases: Handles zero-attempt counts cleanly.
 * Side Effects: None.
 * AI Notes: Zero external helper dependencies (Rule 117 Gate 13).
 */
export class SuperadminAnalyticsSecurityReportsRagMapper {
  /**
   * @description Converts a security analytics overview snapshot into markdown text.
   * @param report - Computed security analytics report snapshot.
   * @returns Structured RAG document wrapper containing markdown text.
   */
  static toRagDocument(report: SecurityAnalyticsReportOverview): SecurityReportsRagDocument {
    const document = [
      '# Superadmin Security Analytics Report',
      `- **Blocked Attempts (24h / Window):** ${report.blockedAttempts24h}`,
      `- **MFA Adoption:** ${report.mfaAdoptionPercent}%`,
      `- **Generated At:** ${report.generatedAt}`,
    ].join('\n');

    return {
      format: 'rag',
      module: 'superadmin-analytics-security-reports',
      document,
    };
  }
}
