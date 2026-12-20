// RESPONSIBILITY: AI/RAG structured projection mapper for admin-lockers-matrix (Rule 117).
// FLOW: AdminLockersMatrixQueryController -> admin-lockers-matrix-rag.mapper.ts -> PII-redacted output

export interface AdminLockersMatrixRagDocument {
  readonly id: string;
  readonly source: 'admin-lockers-matrix';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'phone',
  'mobile',
  'studentName',
  'studentPhone',
  'studentEmail',
  'smartId',
  'allottedByManager',
  'allottedByStaffId',
  'password',
  'passwordHash',
  'token',
  'secret',
  'otp',
  'aadhaar',
  'pan',
]);

export function mapAdminLockersMatrixToRag(item: unknown, index = 0): AdminLockersMatrixRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : `admin-lockers-matrix-${String(index)}`;
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.lockerCode === 'string' && rec.lockerCode) ||
    id;
  return {
    id,
    source: 'admin-lockers-matrix',
    title,
    summary: `admin-lockers-matrix record ${title}`,
    metadata,
  };
}

export function mapAdminLockersMatrixListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminLockersMatrixToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminLockersMatrixToRag(item, idx))
      : mapAdminLockersMatrixToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminLockersMatrixToRag(payload, 0);
}
