// RESPONSIBILITY: Formats messaging-wallets-credit-overview channel balances into compact, allowlisted RAG markdown documents.
// FLOW: controller -> SuperadminMessagingWalletsCreditOverviewRagMapper -> mapped output

const ALLOWED_KEYS = ['channel', 'availableCredits', 'reservedCredits', 'lowBalanceThreshold'] as const;

export class SuperadminMessagingWalletsCreditOverviewRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): { format: 'rag'; module: string; total: number; document: string } {
    const lines = records.map((r, i) => {
      const fields = ALLOWED_KEYS.filter((k) => r[k] !== undefined).map((k) => `${k}=${String(r[k])}`);
      return `${i + 1}. ${fields.length > 0 ? fields.join(', ') : 'no_fields'}`;
    });
    return { format: 'rag', module: 'superadmin-messaging-wallets-credit-overview', total: records.length, document: lines.join('\n') };
  }
}
