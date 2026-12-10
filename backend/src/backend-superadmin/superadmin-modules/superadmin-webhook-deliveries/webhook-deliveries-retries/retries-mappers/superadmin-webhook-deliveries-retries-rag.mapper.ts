// RESPONSIBILITY: Formats webhook-deliveries-retries domain records into compact RAG markdown documents.
// FLOW: services -> SuperadminWebhookDeliveriesRetriesRagMapper -> mapped output

export class SuperadminWebhookDeliveriesRetriesRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): { format: 'rag'; module: string; total: number; document: string } {
    const lines = records.map((r, i) => `${i + 1}. ${JSON.stringify(r)}`);
    return { format: 'rag', module: 'superadmin-webhook-deliveries-retries', total: records.length, document: lines.join('\n') };
  }
}
