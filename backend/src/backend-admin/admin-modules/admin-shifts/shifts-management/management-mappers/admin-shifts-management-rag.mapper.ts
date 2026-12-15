// RESPONSIBILITY: AI/RAG structured projection mapper for admin-shifts-management (Rule 117).
// FLOW: AdminShiftsManagementQueryController -> admin-shifts-management-rag.mapper.ts -> mapped output

export interface AdminShiftsManagementRagDocument {
  readonly id: string;
  readonly source: 'admin-shifts-management';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'contactEmail',
  'contact_email',
  'userEmail',
  'user_email',
  'actorEmail',
  'actor_email',
  'phone',
  'mobile',
  'phoneNumber',
  'mobileNumber',
  'contactPhone',
  'contact_phone',
  'ipAddress',
  'ip_address',
  'password',
  'passwordHash',
  'token',
  'secret',
  'otp',
  'aadhaar',
  'pan',
]);

export function mapAdminShiftsManagementToRag(item: unknown, index = 0): AdminShiftsManagementRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'admin-shifts-management-' + String(index);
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
