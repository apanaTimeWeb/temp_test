// RESPONSIBILITY: Formats users-security-accounts domain records into compact RAG markdown documents.
// FLOW: services -> SuperadminUsersSecurityAccountsRagMapper -> mapped output

export class SuperadminUsersSecurityAccountsRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): { format: 'rag'; module: string; total: number; document: string } {
    const lines = records.map((r, i) => `${i + 1}. ${JSON.stringify(r)}`);
    return { format: 'rag', module: 'superadmin-users-security-accounts', total: records.length, document: lines.join('\n') };
  }
}
