// RESPONSIBILITY: Formats notifications-delivery-logs into compact, PII-free RAG markdown documents (strips recipient).
// FLOW: controller -> SuperadminNotificationsDeliveryLogsRagMapper -> mapped output

const ALLOWED_KEYS = ['id', 'channel', 'status', 'sentAt'] as const;

export class SuperadminNotificationsDeliveryLogsRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): { format: 'rag'; module: string; total: number; document: string } {
    const lines = records.map((r, i) => {
      const fields = ALLOWED_KEYS.filter((k) => r[k] !== undefined && r[k] !== null).map((k) => `${k}=${String(r[k])}`);
      return `${i + 1}. ${fields.length > 0 ? fields.join(', ') : 'no_fields'}`;
    });
    return { format: 'rag', module: 'superadmin-notifications-delivery-logs', total: records.length, document: lines.join('\n') };
  }
}
