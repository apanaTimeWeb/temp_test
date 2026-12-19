// RESPONSIBILITY: Safely unwrap array and object payloads from canonical ApiResponse<T> envelopes inside subscriptions_overview (Strict WET).
// FLOW: API client / hook -> SuperadminSubscriptionsOverviewEnvelope -> narrowed array/object payload or null.

/**
 * Unwraps an array payload from either a canonical `{ success, data }` envelope or a paginated `{ items | records | rows }` object.
 * @param res Raw API response payload.
 */
export function unwrapSubscriptionArray<T = unknown>(res: unknown): T[] | null {
  if (Array.isArray(res)) return res as T[];
  if (!res || typeof res !== 'object') return null;
  const obj = res as Record<string, unknown>;
  if ('success' in obj && obj.success === false) return null;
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

/**
 * Unwraps a record object payload from a canonical `{ success, data }` envelope.
 * Returns `null` for failed envelopes, arrays, or primitive values.
 * @param res Raw API response payload.
 */
export function unwrapSubscriptionObject<T extends Record<string, unknown> = Record<string, unknown>>(
  res: unknown,
): T | null {
  if (!res || typeof res !== 'object' || Array.isArray(res)) return null;
  const obj = res as Record<string, unknown>;
  if ('success' in obj) {
    if (obj.success === false) return null;
    if (obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
      return obj.data as T;
    }
    return null;
  }
  return obj as T;
}
