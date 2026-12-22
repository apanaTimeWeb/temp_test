// RESPONSIBILITY: Leaf-local envelope unwrapper for security_password_policy API responses (no cross-module helper import).
// FLOW: superadmin_security_password_policy.api.ts -> extractPasswordPolicyObject -> typed payload object or null

export function extractPasswordPolicyObject(raw: unknown): Record<string, unknown> | null {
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
