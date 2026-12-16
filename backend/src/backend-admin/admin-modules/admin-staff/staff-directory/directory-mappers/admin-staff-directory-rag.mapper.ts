// RESPONSIBILITY: AI/RAG structured projection mapper for admin-staff-directory (Rule 117).
// FLOW: AdminStaffDirectoryCommandController | AdminStaffDirectoryQueryController -> admin-staff-directory-rag.mapper.ts -> mapped output

export interface AdminStaffDirectoryRagDocument {
  readonly id: string;
  readonly source: 'admin-staff-directory';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'contactEmail', 'contact_email', 'userEmail', 'user_email', 'actorEmail', 'actor_email',
  'phone', 'phoneNumber', 'phone_number', 'mobile', 'mobileNumber', 'mobile_number', 'contactPhone', 'contact_phone',
  'username', 'password', 'passwordHash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'bankDetails', 'bank_details', 'accountNoMasked', 'ifsc', 'ipAddress', 'ip_address',
]);

export function mapAdminStaffDirectoryToRag(item: unknown, index = 0): AdminStaffDirectoryRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'admin-staff-directory-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.managerName === 'string' && rec.managerName) ||
    (typeof rec.actorName === 'string' && rec.actorName) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-staff-directory',
    title,
    summary: 'admin-staff-directory record ' + title,
    metadata,
  };
}

export function mapAdminStaffDirectoryListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminStaffDirectoryToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminStaffDirectoryToRag(item, idx))
      : mapAdminStaffDirectoryToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminStaffDirectoryToRag(payload, 0);
}
