// RESPONSIBILITY: RAG markdown projection mapper for data-resilience-posture.
// FLOW: SuperadminDataResilienceController -> SuperadminDataResiliencePostureRagMapper

export interface DataResiliencePostureRagDocument {
  format: 'rag';
  module: string;
  total: number;
  document: string;
}

export class SuperadminDataResiliencePostureRagMapper {
  static toRagDocument(records: ReadonlyArray<Record<string, unknown>>): DataResiliencePostureRagDocument {
    const lines = records.map((record, index) => {
      const entries = Object.entries(record)
        .map(([key, value]) => `${key}: ${typeof value === 'object' ? JSON.stringify(value) : String(value ?? '')}`)
        .join(' | ');
      return `${index + 1}. ${entries}`;
    });
    return {
      format: 'rag',
      module: 'data-resilience-posture',
      total: records.length,
      document: lines.length > 0 ? `# Data Resilience Posture\n\n${lines.join('\n')}` : '# Data Resilience Posture\n\nNo records.',
    };
  }
}
