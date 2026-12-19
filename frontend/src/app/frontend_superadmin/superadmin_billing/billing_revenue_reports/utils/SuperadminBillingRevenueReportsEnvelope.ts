// RESPONSIBILITY: Safely unwrap overdue records array from canonical ApiResponse envelopes (Strict WET).
export function extractBillingRevenueReportsArray(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  const root = payload as Record<string, unknown>;
  const data = root.data && typeof root.data === 'object' ? (root.data as Record<string, unknown>) : root;
  const projection = data.projection && typeof data.projection === 'object' ? (data.projection as Record<string, unknown>) : null;
  if (projection && Array.isArray(projection.items)) return projection.items;
  if (Array.isArray(data.items)) return data.items;
  if (Array.isArray(root.data)) return root.data;
  if (Array.isArray(data.records)) return data.records;
  return [];
}
