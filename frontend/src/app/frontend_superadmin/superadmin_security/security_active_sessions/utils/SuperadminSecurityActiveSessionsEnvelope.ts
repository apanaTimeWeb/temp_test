// RESPONSIBILITY: Leaf-local envelope unwrappers for security_active_sessions API responses (no cross-module helper import).
// FLOW: superadmin_security_active_sessions.api.ts -> SuperadminSecurityActiveSessionsEnvelope -> typed payload object/array or null

export function extractActiveSessionsObject(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const envelope = raw as Record<string, unknown>;
  if ('data' in envelope && envelope.data && typeof envelope.data === 'object' && !Array.isArray(envelope.data)) {
    const inner = envelope.data as Record<string, unknown>;
    if ('data' in inner && inner.data && typeof inner.data === 'object' && !Array.isArray(inner.data)) {
      return inner.data as Record<string, unknown>;
    }
    return inner;
  }
  return envelope;
}

export function extractActiveSessionsArray(raw: unknown): unknown[] | null {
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
