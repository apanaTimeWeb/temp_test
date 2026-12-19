// RESPONSIBILITY: Leaf-local unwrap helpers for canonical ApiResponse<T> envelopes in billing_invoices.
// FLOW: Hooks/API -> SuperadminBillingInvoicesEnvelope -> typed array/object payload.

export function unwrapBillingInvoicesObject(res: unknown): Record<string, unknown> | null {
  if (!res || typeof res !== 'object') return null;
  const record = res as Record<string, unknown>;
  const inner = 'data' in record ? record.data : record;
  if (!inner || typeof inner !== 'object' || Array.isArray(inner)) return null;
  return inner as Record<string, unknown>;
}

export function unwrapBillingInvoicesArray<T = unknown>(res: unknown): T[] | null {
  if (Array.isArray(res)) return res as T[];
  if (!res || typeof res !== 'object') return null;
  const record = res as Record<string, unknown>;
  const inner = 'data' in record ? record.data : record;
  if (Array.isArray(inner)) return inner as T[];
  if (inner && typeof inner === 'object' && Array.isArray((inner as Record<string, unknown>).items)) {
    return (inner as Record<string, unknown>).items as T[];
  }
  return null;
}
