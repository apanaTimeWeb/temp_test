// RESPONSIBILITY: AI/RAG structured projection mapper for admin-settings-profile (Rule 117).
// FLOW: AdminSettingsProfileQueryController -> admin-settings-profile-rag.mapper.ts -> mapped output

export interface AdminSettingsProfileRagDocument {
  readonly id: string;
  readonly source: 'admin-settings-profile';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'contactemail', 'contact_email',
  'phone', 'contactphone', 'contact_phone',
  'mobile', 'ipaddress', 'ip_address',
  'licensekey', 'license_key',
  'libraryid', 'library_id', 'tenantid', 'tenant_id', 'userid', 'user_id',
  'signedinaccount', 'signed_in_account', 'username', 'displayname', 'display_name',
  'address', 'dob', 'documents',
  'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 4 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => scrubRagValue(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase())) out[k] = scrubRagValue(v, depth + 1);
  }
  return out;
}

export function mapAdminSettingsProfileToRag(item: unknown, index = 0): AdminSettingsProfileRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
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
