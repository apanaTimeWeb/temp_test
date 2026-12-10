// RESPONSIBILITY: Formats security-audit-logs domain records into compact RAG markdown documents.
export class SuperadminSecurityAuditLogsRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): { format: 'rag'; module: string; total: number; document: string } {
    const lines = records.map((r, i) => `${i + 1}. ${JSON.stringify(r)}`);
    return { format: 'rag', module: 'superadmin-security-audit-logs', total: records.length, document: lines.join('\n') };
  }
}
