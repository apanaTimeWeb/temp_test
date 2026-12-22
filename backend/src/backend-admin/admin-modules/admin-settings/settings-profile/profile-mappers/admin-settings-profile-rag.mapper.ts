// RESPONSIBILITY: AI/RAG structured projection mapper for admin-settings-profile (Rule 117).
// FLOW: AdminSettingsProfileQueryController -> admin-settings-profile-rag.mapper.ts -> mapped output

export interface AdminSettingsProfileRagDocument {
  readonly id: string;
  readonly source: 'admin-settings-profile';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'contactEmail', 'contact_email',
  'phone', 'contactPhone', 'contact_phone',
  'mobile', 'ipAddress', 'ip_address',
  'licenseKey', 'license_key',
  'address', 'dob', 'documents',
  'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapAdminSettingsProfileToRag(item: unknown, index = 0): AdminSettingsProfileRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'admin-settings-profile-' + String(index);
  const title =
    (typeof rec.libraryName === 'string' && rec.libraryName) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-settings-profile',
    title,
    summary: 'admin-settings-profile record ' + title,
    metadata,
  };
}

export function mapAdminSettingsProfileListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminSettingsProfileToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminSettingsProfileToRag(item, idx))
      : mapAdminSettingsProfileToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminSettingsProfileToRag(payload, 0);
}
