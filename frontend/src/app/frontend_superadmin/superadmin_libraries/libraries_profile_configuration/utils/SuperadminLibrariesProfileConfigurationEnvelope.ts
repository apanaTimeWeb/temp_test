// RESPONSIBILITY: Safely unwrap object payload from canonical ApiResponse envelopes (leaf-local Strict WET).
export function extractProfileObject(payload: unknown): Record<string, unknown> | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const root = payload as Record<string, unknown>;
  if (root.data && typeof root.data === 'object' && !Array.isArray(root.data)) {
    const inner = root.data as Record<string, unknown>;
    if (inner.data && typeof inner.data === 'object' && !Array.isArray(inner.data)) {
      return inner.data as Record<string, unknown>;
    }
    return inner;
  }
  return root;
}
