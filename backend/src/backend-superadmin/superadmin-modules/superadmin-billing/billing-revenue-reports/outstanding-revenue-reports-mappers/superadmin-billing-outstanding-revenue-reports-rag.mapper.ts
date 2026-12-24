// RESPONSIBILITY: Formats billing-outstanding-revenue-reports projections into PII-free compact RAG markdown documents (Rule 17, Rule 35, Rule 117).
// FLOW: QueryController -> SuperadminBillingOutstandingRevenueReportsRagMapper -> markdown output

import { SUPERADMIN_BILLING_OUTSTANDING_REPORTS_MODULE } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-constants/superadmin-billing-outstanding-revenue-reports-constants.js';

export class SuperadminBillingOutstandingRevenueReportsRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): {
    format: 'rag';
    module: string;
    total: number;
    document: string;
  } {
    const safe = (v: unknown) => String(v ?? '').replace(/[\r\n\t`|\u0000-\u001F\u007F]+/g, ' ').trim();
    const lines: string[] = ['# Superadmin Outstanding Revenue Reports'];
    records.forEach((record, index) => {
      const tenant = typeof record.tenant === 'string' ? safe(record.tenant) : undefined;
      const totalOutstanding = record.totalOutstandingAmount ?? record.outstandingAmount;
      const overdueAccounts = record.overdueAccountsCount;
      const bucket0To7 = record.bucket0To7Days;
      const bucket8To30 = record.bucket8To30Days;
      const bucket31To60 = record.bucket31To60Days;
      const bucket60Plus = record.bucket60PlusDays;
      const parts: string[] = [`${index + 1}.`];
      if (tenant) parts.push(`Tenant: ${tenant}`);
      if (totalOutstanding !== undefined) parts.push(`Outstanding: ${String(totalOutstanding)}`);
      if (overdueAccounts !== undefined) parts.push(`Overdue Accounts: ${String(overdueAccounts)}`);
      if (bucket0To7 !== undefined) parts.push(`0-7d: ${String(bucket0To7)}`);
      if (bucket8To30 !== undefined) parts.push(`8-30d: ${String(bucket8To30)}`);
      if (bucket31To60 !== undefined) parts.push(`31-60d: ${String(bucket31To60)}`);
      if (bucket60Plus !== undefined) parts.push(`60+d: ${String(bucket60Plus)}`);
      lines.push(parts.join(' | '));
    });

    return {
      format: 'rag',
      module: SUPERADMIN_BILLING_OUTSTANDING_REPORTS_MODULE,
      total: records.length,
      document: lines.join('\n'),
    };
  }
}
