// RESPONSIBILITY: Leaf-local envelope unwrappers for data_overview API responses (no cross-module helper import).
// FLOW: superadmin_data_overview.api.ts -> SuperadminDataOverviewEnvelope -> typed payload array or null

export function extractDataOverviewArray(raw: unknown): unknown[] | null {
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== 'object') return null;
  const envelope = raw as Record<string, unknown>;
  if ('data' in envelope) {
    const data = envelope.data;
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object') {
      const inner = data as Record<string, unknown>;
      if (Array.isArray(inner.items)) return inner.items;
      if (Array.isArray(inner.data)) return inner.data;
    }
  }
  if (Array.isArray(envelope.items)) return envelope.items;
  return null;
}
