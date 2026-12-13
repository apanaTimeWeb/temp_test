// RESPONSIBILITY: Formats api-rate-limits-policy domain records into compact RAG markdown documents.
// FLOW: services -> SuperadminApiRateLimitsPolicyRagMapper -> mapped output

export class SuperadminApiRateLimitsPolicyRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): { format: 'rag'; module: string; total: number; document: string } {
    const lines = records.map((r, i) => `${i + 1}. ${JSON.stringify(r)}`);
    return { format: 'rag', module: 'superadmin-api-rate-limits-policy', total: records.length, document: lines.join('\n') };
  }
}
