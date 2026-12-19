// RESPONSIBILITY: Leaf-local safe array extraction for ApiResponse envelopes (Strict WET).
export function extractBranchesArray(payload: unknown): unknown[] | null {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return null;
  const root = payload as Record<string, unknown>;
  if (Array.isArray(root.data)) return root.data;
  if (root.data && typeof root.data === 'object') {
    const inner = root.data as Record<string, unknown>;
    if (Array.isArray(inner.items)) return inner.items;
    if (Array.isArray(inner.data)) return inner.data;
    if (inner.data && typeof inner.data === 'object') {
      const nested = inner.data as Record<string, unknown>;
      if (Array.isArray(nested.items)) return nested.items;
    }
  }
  if (Array.isArray(root.items)) return root.items;
  return null;
}
