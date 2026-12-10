// RESPONSIBILITY: Formats notifications-templates domain records into compact RAG markdown documents.
// FLOW: services -> SuperadminNotificationsTemplatesRagMapper -> mapped output

export class SuperadminNotificationsTemplatesRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): { format: 'rag'; module: string; total: number; document: string } {
    const lines = records.map((r, i) => `${i + 1}. ${JSON.stringify(r)}`);
    return { format: 'rag', module: 'superadmin-notifications-templates', total: records.length, document: lines.join('\n') };
  }
}
