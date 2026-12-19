// RESPONSIBILITY: Leaf-local envelope unwrappers for data_restore_operations API responses.
// FLOW: superadmin_data_restore_operations.api.ts -> SuperadminDataRestoreOperationsEnvelope -> typed array or null

export function extractRestoreOperationsArray(raw: unknown): unknown[] | null {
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
