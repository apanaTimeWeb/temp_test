// RESPONSIBILITY: AI/RAG structured projection mapper for admin-seats-matrix (Rule 117).
// FLOW: AdminSeatsMatrixCommandController | AdminSeatsMatrixQueryController -> admin-seats-matrix-rag.mapper.ts -> mapped output

export interface AdminSeatsMatrixRagDocument {
  readonly id: string;
  readonly source: 'admin-seats-matrix';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'parentPhone', 'parentEmail', 'address', 'dob', 'documents', 'studentName', 'memberCode', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapAdminSeatsMatrixToRag(item: unknown, index = 0): AdminSeatsMatrixRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'admin-seats-matrix-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-seats-matrix',
    title,
    summary: 'admin-seats-matrix record ' + title,
    metadata,
  };
}

export function mapAdminSeatsMatrixListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminSeatsMatrixToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminSeatsMatrixToRag(item, idx))
      : mapAdminSeatsMatrixToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminSeatsMatrixToRag(payload, 0);
}
