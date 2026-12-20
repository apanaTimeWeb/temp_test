// RESPONSIBILITY: AI/RAG structured projection mapper for admin-seats-management (Rule 117).
// FLOW: AdminSeatsManagementQueryController -> admin-seats-management-rag.mapper.ts -> mapped output

export interface AdminSeatsManagementRagDocument {
  readonly id: string;
  readonly source: 'admin-seats-management';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'parentPhone', 'parentEmail', 'address', 'dob', 'documents', 'assignedTo', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapAdminSeatsManagementToRag(item: unknown, index = 0): AdminSeatsManagementRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'admin-seats-management-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-seats-management',
    title,
    summary: 'admin-seats-management record ' + title,
    metadata,
  };
}

export function mapAdminSeatsManagementListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminSeatsManagementToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminSeatsManagementToRag(item, idx))
      : mapAdminSeatsManagementToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminSeatsManagementToRag(payload, 0);
}
