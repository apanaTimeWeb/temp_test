// RESPONSIBILITY: AI/RAG structured projection mapper for admin-shifts-management (Rule 117).
// FLOW: AdminShiftsManagementQueryController -> admin-shifts-management-rag.mapper.ts -> mapped output

export interface AdminShiftsManagementRagDocument {
  readonly id: string;
  readonly source: 'admin-shifts-management';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'contactemail', 'contact_email', 'useremail', 'user_email', 'actoremail', 'actor_email',
  'phone', 'mobile', 'phonenumber', 'phone_number', 'mobilenumber', 'mobile_number', 'contactphone', 'contact_phone',
  'ipaddress', 'ip_address', 'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'tenantid', 'tenant_id', 'userid', 'user_id', 'actorid', 'actor_id', 'memberid', 'member_id',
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

export function mapAdminShiftsManagementToRag(item: unknown, index = 0): AdminShiftsManagementRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = typeof rec.id === 'string' && rec.id ? rec.id : 'admin-shifts-management-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-shifts-management',
    title,
    summary: 'admin-shifts-management record ' + title,
    metadata,
  };
}

export function mapAdminShiftsManagementListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminShiftsManagementToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminShiftsManagementToRag(item, idx))
      : mapAdminShiftsManagementToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminShiftsManagementToRag(payload, 0);
}
