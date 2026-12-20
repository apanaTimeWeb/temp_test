// RESPONSIBILITY: AI/RAG structured projection mapper with strict PII & anonymous redaction (Rule 117).
// FLOW: AdminCommunicationComplaintsQueryController -> admin-communication-complaints-rag.mapper.ts -> RAG output

export interface AdminCommunicationComplaintsRagDocument {
  readonly id: string;
  readonly source: 'admin-communication-complaints';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'phone',
  'mobile',
  'password',
  'passwordHash',
  'token',
  'secret',
  'otp',
  'aadhaar',
  'pan',
  'studentName',
  'studentPhone',
  'memberId',
  'resolvedBy',
  'student_name',
  'student_phone',
  'member_id',
  'resolved_by',
]);

export function mapAdminCommunicationComplaintsToRag(item: unknown, index = 0): AdminCommunicationComplaintsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : `admin-communication-complaints-${String(index)}`;
  const title =
    (typeof rec.subject === 'string' && rec.subject) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    id;
  return {
    id,
    source: 'admin-communication-complaints',
    title,
    summary: `admin-communication-complaints record ${title}`,
    metadata,
  };
}

export function mapAdminCommunicationComplaintsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminCommunicationComplaintsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminCommunicationComplaintsToRag(item, idx))
      : mapAdminCommunicationComplaintsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminCommunicationComplaintsToRag(payload, 0);
}
