// RESPONSIBILITY: Formats notifications-usage domain records into compact RAG markdown documents.
// FLOW: services -> SuperadminNotificationsUsageRagMapper -> mapped output

export class SuperadminNotificationsUsageRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): { format: 'rag'; module: string; total: number; document: string } {
    const lines = records.map((r, i) => `${i + 1}. ${JSON.stringify(r)}`);
    return { format: 'rag', module: 'superadmin-notifications-usage', total: records.length, document: lines.join('\n') };
  }
}
