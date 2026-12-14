// RESPONSIBILITY: Formats notifications-delivery-logs domain records into compact RAG markdown documents.
// FLOW: services -> SuperadminNotificationsDeliveryLogsRagMapper -> mapped output

export class SuperadminNotificationsDeliveryLogsRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): { format: 'rag'; module: string; total: number; document: string } {
    const lines = records.map((r, i) => `${i + 1}. ${JSON.stringify(r)}`);
    return { format: 'rag', module: 'superadmin-notifications-delivery-logs', total: records.length, document: lines.join('\n') };
  }
}
