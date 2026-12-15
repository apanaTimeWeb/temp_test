// RESPONSIBILITY: AI/RAG structured projection mapper for admin-settings-security (Rule 117).
// FLOW: AdminSettingsSecurityQueryController -> admin-settings-security-rag.mapper.ts -> mapped output

export interface AdminSettingsSecurityRagDocument {
  readonly id: string;
  readonly source: 'admin-settings-security';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'userEmail', 'user_email', 'actorEmail', 'actor_email',
  'phone', 'mobile', 'account',
  'ipAddress', 'ip_address', 'ipAllowlist', 'ip_allowlist',
  'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapAdminSettingsSecurityToRag(item: unknown, index = 0): AdminSettingsSecurityRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'admin-settings-security-' + String(index);
  const title =
    (typeof rec.actionTitle === 'string' && rec.actionTitle) ||
    (typeof rec.displayName === 'string' && rec.displayName) ||
    (typeof rec.userName === 'string' && rec.userName) ||
    (typeof rec.operation === 'string' && rec.operation) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-settings-security',
    title,
    summary: 'admin-settings-security record ' + title,
    metadata,
  };
}

export function mapAdminSettingsSecurityListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminSettingsSecurityToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminSettingsSecurityToRag(item, idx))
      : mapAdminSettingsSecurityToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminSettingsSecurityToRag(payload, 0);
}
