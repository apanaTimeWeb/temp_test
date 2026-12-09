// RESPONSIBILITY: Safely unwrap array payloads from either { success, data } envelopes or { items/records/total } objects.
export function extractSuperadminArray<T = unknown>(res: unknown): T[] | null {
  if (Array.isArray(res)) return res as T[];
  if (!res || typeof res !== 'object') return null;
  const obj = res as Record<string, unknown>;
  if (Array.isArray(obj.data)) return obj.data as T[];
  if (obj.data && typeof obj.data === 'object') {
    const inner = obj.data as Record<string, unknown>;
    if (Array.isArray(inner.items)) return inner.items as T[];
    if (Array.isArray(inner.records)) return inner.records as T[];
    if (Array.isArray(inner.rows)) return inner.rows as T[];
    if (Array.isArray(inner.data)) return inner.data as T[];
  }
  if (Array.isArray(obj.items)) return obj.items as T[];
  if (Array.isArray(obj.records)) return obj.records as T[];
  if (Array.isArray(obj.rows)) return obj.rows as T[];
  return null;
}
