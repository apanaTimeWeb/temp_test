// RESPONSIBILITY: Formats security-overview posture records into sanitized RAG markdown documents.
// FLOW: controllers/services -> SuperadminSecurityOverviewRagMapper -> mapped output

function sanitizeLine(value: unknown): string {
  return String(value ?? '')
    .replace(/[\r\n|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export class SuperadminSecurityOverviewRagMapper {
  static toRagDocument(records: readonly Record<string, unknown>[]): {
    format: 'rag';
    module: string;
    total: number;
    document: string;
  } {
    const lines = records.map((r, i) => {
      const pairs = Object.entries(r)
        .filter(([k]) => k !== 'threatEvents')
        .map(([k, v]) => `${sanitizeLine(k)}=${sanitizeLine(Array.isArray(v) ? v.join(',') : v)}`);
      if (Array.isArray(r.threatEvents)) {
        pairs.push(`threatEventsCount=${r.threatEvents.length}`);
      }
      return `${i + 1}. ${pairs.join(' | ')}`;
    });
    return {
      format: 'rag',
      module: 'superadmin-security-overview',
      total: records.length,
      document: lines.join('\n'),
    };
  }
}
