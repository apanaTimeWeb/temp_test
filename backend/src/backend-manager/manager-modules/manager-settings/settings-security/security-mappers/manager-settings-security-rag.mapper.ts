// RESPONSIBILITY: AI/RAG structured projection mapper for manager-settings-security (Rule 117).
// FLOW: ManagerSettingsSecurityCommandController | ManagerSettingsSecurityQueryController -> manager-settings-security-rag.mapper.ts -> mapped output

export interface ManagerSettingsSecurityRagDocument {
  readonly id: string;
  readonly source: 'manager-settings-security';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'secretKey', 'secretRef', 'qrPayload', 'backupCodes', 'ip', 'ipAddress', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerSettingsSecurityToRag(item: unknown, index = 0): ManagerSettingsSecurityRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-settings-security-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-settings-security',
    title,
    summary: 'manager-settings-security record ' + title,
    metadata,
  };
}

export function mapManagerSettingsSecurityListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerSettingsSecurityToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerSettingsSecurityToRag(item, idx))
      : mapManagerSettingsSecurityToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerSettingsSecurityToRag(payload, 0);
}
