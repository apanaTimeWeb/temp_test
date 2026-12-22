// RESPONSIBILITY: Safely unwrap directory rows from canonical ApiResponse envelopes (Strict WET).
export function extractLibrariesOverviewArray(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  const root = payload as Record<string, unknown>;
  if (Array.isArray(root.data)) return root.data;
  const data = root.data && typeof root.data === 'object' ? (root.data as Record<string, unknown>) : root;
  if (Array.isArray(data.items)) return data.items;
  if (Array.isArray(data.records)) return data.records;
  if (Array.isArray(data.rows)) return data.rows;
  return [];
}
