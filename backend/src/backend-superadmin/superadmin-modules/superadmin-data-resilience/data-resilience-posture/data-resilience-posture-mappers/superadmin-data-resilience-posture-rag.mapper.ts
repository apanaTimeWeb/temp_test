// RESPONSIBILITY: Formats data-resilience-posture domain records into compact RAG markdown documents.
// FLOW: services -> SuperadminDataResiliencePostureRagMapper -> mapped output

export class SuperadminDataResiliencePostureRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): { format: 'rag'; module: string; total: number; document: string } {
    const lines = records.map((r, i) => `${i + 1}. ${JSON.stringify(r)}`);
    return { format: 'rag', module: 'superadmin-data-resilience-posture', total: records.length, document: lines.join('\n') };
  }
}
