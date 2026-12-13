// RESPONSIBILITY: Formats billing-transactions-ledger domain records into compact RAG markdown documents.
// FLOW: services -> SuperadminBillingTransactionsLedgerRagMapper -> mapped output

export class SuperadminBillingTransactionsLedgerRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): { format: 'rag'; module: string; total: number; document: string } {
    const lines = records.map((r, i) => `${i + 1}. ${JSON.stringify(r)}`);
    return { format: 'rag', module: 'superadmin-billing-transactions-ledger', total: records.length, document: lines.join('\n') };
  }
}
