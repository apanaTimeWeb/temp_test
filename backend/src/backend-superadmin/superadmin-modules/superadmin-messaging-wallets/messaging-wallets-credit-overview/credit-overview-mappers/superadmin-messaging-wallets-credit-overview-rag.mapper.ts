// RESPONSIBILITY: Formats messaging-wallets-credit-overview domain records into compact RAG markdown documents.
export class SuperadminMessagingWalletsCreditOverviewRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): { format: 'rag'; module: string; total: number; document: string } {
    const lines = records.map((r, i) => `${i + 1}. ${JSON.stringify(r)}`);
    return { format: 'rag', module: 'superadmin-messaging-wallets-credit-overview', total: records.length, document: lines.join('\n') };
  }
}
