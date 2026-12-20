// RESPONSIBILITY: Formats notifications-usage KPI summaries into compact, PII-free RAG markdown documents (strips recentFailures/recipientName).
// FLOW: controller -> SuperadminNotificationsUsageRagMapper -> mapped output

const ALLOWED_KPI_KEYS = [
  'emailSent',
  'smsSent',
  'whatsappSent',
  'totalSent',
  'deliveredCount',
  'deliveryRatePercent',
  'totalFailed',
  'activeAutomatedTriggersCount',
] as const;

export class SuperadminNotificationsUsageRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): { format: 'rag'; module: string; total: number; document: string } {
    const lines = records.map((r, i) => {
      const fields = ALLOWED_KPI_KEYS.filter((k) => typeof r[k] === 'number' && Number.isFinite(r[k] as number)).map((k) => `${k}=${r[k]}`);
      return `${i + 1}. ${fields.length > 0 ? fields.join(', ') : 'no_kpi_fields'}`;
    });
    return { format: 'rag', module: 'superadmin-notifications-usage', total: records.length, document: lines.join('\n') };
  }
}
