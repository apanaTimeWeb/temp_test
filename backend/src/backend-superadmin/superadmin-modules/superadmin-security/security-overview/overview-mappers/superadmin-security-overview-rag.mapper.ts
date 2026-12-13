// RESPONSIBILITY: Formats security-overview posture records into compact RAG markdown documents.
// FLOW: controllers/services -> SuperadminSecurityOverviewRagMapper -> mapped output

export class SuperadminSecurityOverviewRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): {
    format: 'rag';
    module: string;
    total: number;
    document: string;
  } {
    const lines = records.map((r, i) => `${i + 1}. ${JSON.stringify(r)}`);
    return {
      format: 'rag',
      module: 'superadmin-security-overview',
      total: records.length,
      document: lines.join('\n'),
    };
  }
}
