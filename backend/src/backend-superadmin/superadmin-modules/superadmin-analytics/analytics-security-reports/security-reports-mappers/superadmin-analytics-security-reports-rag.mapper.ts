// RESPONSIBILITY: Formats analytics-security-reports overview snapshots into PII-free compact RAG markdown documents (Rule 117).
// FLOW: SuperadminAnalyticsSecurityReportsQueryController -> SuperadminAnalyticsSecurityReportsRagMapper -> markdown output

import { SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MODULE_NAME } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';

import type { SecurityAnalyticsReportOverview } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-types/superadmin-analytics-security-reports-types.js';

export interface SecurityReportsRagDocument {
  readonly format: 'rag';
  readonly module: typeof SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MODULE_NAME;
  readonly document: string;
}

/**
 * Self-contained PII-free RAG markdown projection mapper for analytics-security-reports.
 * Intent: Serialize aggregate security posture KPIs into concise markdown for LLM/RAG consumers without exposing admin emails or raw IP addresses.
 * Edge Cases: Handles zero-attempt counts and empty trend windows cleanly.
 * Side Effects: None.
 * AI Notes: Zero external helper dependencies (Rule 117 Gate 13).
 */
export class SuperadminAnalyticsSecurityReportsRagMapper {
  /**
   * @description Converts a security analytics overview snapshot into PII-free markdown text.
   * @param report - Computed security analytics report snapshot.
   * @returns Structured RAG document wrapper containing markdown text.
   */
  static toRagDocument(report: SecurityAnalyticsReportOverview): SecurityReportsRagDocument {
    const lines = [
      '# Superadmin Security Analytics Report',
      `- **Blocked Attempts (Window / 24h):** ${report.blockedAttempts24h}`,
      `- **MFA Adoption:** ${report.mfaAdoptionPercent}%`,
      `- **Total Logins:** ${report.kpis.totalLogins}`,
      `- **Failed Logins:** ${report.kpis.failedLogins}`,
      `- **Locked Accounts (Current Global):** ${report.kpis.lockedAccounts}`,
      `- **Permission Changes:** ${report.kpis.permissionChanges}`,
      `- **Data Exports:** ${report.kpis.dataExports}`,
      `- **Suspicious Activities:** ${report.kpis.suspiciousActivities}`,
      `- **Matched Events:** ${report.totalCount}`,
      `- **Generated At:** ${report.generatedAt}`,
    ];

    if (report.kpis.threatDistribution.length > 0) {
      lines.push('', '## Threat Distribution');
      for (const item of report.kpis.threatDistribution) {
        lines.push(`- **${item.category}:** ${item.count} (${item.percentage}%)`);
      }
    }

    return {
      format: 'rag',
      module: SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MODULE_NAME,
      document: lines.join('\n'),
    };
  }
}
