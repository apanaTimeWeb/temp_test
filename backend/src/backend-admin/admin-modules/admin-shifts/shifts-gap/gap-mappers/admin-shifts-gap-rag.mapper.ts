// RESPONSIBILITY: AI/RAG structured projection mapper for admin-shifts-gap (Rule 117).
// FLOW: AdminShiftsGapQueryController -> admin-shifts-gap-rag.mapper.ts -> mapped output

export interface AdminShiftsGapRagDocument {
  readonly id: string;
  readonly source: 'admin-shifts-gap';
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

export function mapAdminShiftsGapToRag(item: unknown, index = 0): AdminShiftsGapRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id =
    (typeof rec.shiftId === 'string' && rec.shiftId) ||
    (typeof rec.id === 'string' && rec.id) ||
    'admin-shifts-gap-' + String(index);
  const title =
    (typeof rec.shiftName === 'string' && rec.shiftName) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-shifts-gap',
    title,
    summary: 'admin-shifts-gap record ' + title,
    metadata,
  };
}

export function mapAdminShiftsGapListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminShiftsGapToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminShiftsGapToRag(item, idx))
      : mapAdminShiftsGapToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminShiftsGapToRag(payload, 0);
}
