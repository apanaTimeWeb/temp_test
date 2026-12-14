// RESPONSIBILITY: Formats billing-outstanding-revenue-reports domain records into compact RAG markdown documents.
// FLOW: services -> SuperadminBillingOutstandingRevenueReportsRagMapper -> mapped output

export class SuperadminBillingOutstandingRevenueReportsRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): { format: 'rag'; module: string; total: number; document: string } {
    const lines = records.map((r, i) => `${i + 1}. ${JSON.stringify(r)}`);
    return { format: 'rag', module: 'superadmin-billing-outstanding-revenue-reports', total: records.length, document: lines.join('\n') };
  }
}
