// RESPONSIBILITY: Formats accounting-financial-ledger domain records into compact RAG markdown documents.
// FLOW: services -> SuperadminAccountingFinancialLedgerRagMapper -> mapped output

export class SuperadminAccountingFinancialLedgerRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): { format: 'rag'; module: string; total: number; document: string } {
    const lines = records.map((r, i) => `${i + 1}. ${JSON.stringify(r)}`);
    return { format: 'rag', module: 'superadmin-accounting-financial-ledger', total: records.length, document: lines.join('\n') };
  }
}
