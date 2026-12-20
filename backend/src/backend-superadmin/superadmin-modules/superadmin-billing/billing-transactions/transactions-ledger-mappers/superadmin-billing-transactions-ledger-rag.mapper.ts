// RESPONSIBILITY: Formats billing-transactions-ledger KPI projections into compact, PII-free RAG markdown documents.
// FLOW: SuperadminBillingTransactionsLedgerQueryController -> SuperadminBillingTransactionsLedgerRagMapper -> markdown projection

const ALLOWED_KPI_KEYS = [
  'totalTransactions',
  'successCount',
  'failedCount',
  'refundedCount',
  'grossAmount',
  'totalFees',
  'netSettledAmount',
] as const;

export class SuperadminBillingTransactionsLedgerRagMapper {
  /**
   * Formats summary KPI fields into a compact RAG document without leaking PII, UTRs, or raw item payloads.
   */
  static toRagDocument(records: readonly Record<string, unknown>[]): {
    format: 'rag';
    module: string;
    total: number;
    document: string;
  } {
    const lines = records.map((record, index) => {
      const pairs: string[] = [];
      for (const key of ALLOWED_KPI_KEYS) {
        const value = record[key];
        if (typeof value === 'number' && Number.isFinite(value)) {
          pairs.push(`${key}=${value}`);
        }
      }
      return `${index + 1}. ${pairs.length > 0 ? pairs.join(', ') : 'no_kpi_fields'}`;
    });
    return {
      format: 'rag',
      module: 'superadmin-billing-transactions-ledger',
      total: records.length,
      document: lines.join('\n'),
    };
  }
}
