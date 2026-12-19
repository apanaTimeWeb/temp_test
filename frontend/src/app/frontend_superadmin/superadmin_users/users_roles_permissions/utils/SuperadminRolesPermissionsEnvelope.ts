// RESPONSIBILITY: Leaf-local envelope unwrapping, query URL builder, and array extraction (Strict WET).
import type { ApiResponse } from '@/lib/api';

export function buildRolesQueryUrl(base: string, params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && String(v).trim().length > 0) qs.set(k, String(v));
  }
  const encoded = qs.toString();
  return encoded ? `${base}?${encoded}` : base;
}

export function toRolesApiEnvelope(res: unknown): ApiResponse<unknown> {
  if (res && typeof res === 'object' && 'success' in res) return res as ApiResponse<unknown>;
  return { success: true, data: res, message: 'OK', requestId: '' } as ApiResponse<unknown>;
}

export function extractRolesPermissionsArray(payload: unknown): unknown[] | null {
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
