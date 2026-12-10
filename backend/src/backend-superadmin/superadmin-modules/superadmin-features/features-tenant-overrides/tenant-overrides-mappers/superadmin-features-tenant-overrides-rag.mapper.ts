// RESPONSIBILITY: Formats features-tenant-overrides domain records into compact RAG markdown documents.
// FLOW: services -> SuperadminFeaturesTenantOverridesRagMapper -> mapped output

export class SuperadminFeaturesTenantOverridesRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): { format: 'rag'; module: string; total: number; document: string } {
    const lines = records.map((r, i) => `${i + 1}. ${JSON.stringify(r)}`);
    return { format: 'rag', module: 'superadmin-features-tenant-overrides', total: records.length, document: lines.join('\n') };
  }
}
