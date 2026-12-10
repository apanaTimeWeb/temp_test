// RESPONSIBILITY: AI/RAG structured projection mapper for manager-members-enquiries (Rule 117).
// FLOW: ManagerMembersEnquiriesCommandController | ManagerMembersEnquiriesQueryController -> manager-members-enquiries-rag.mapper.ts -> mapped output

export interface ManagerMembersEnquiriesRagDocument {
  readonly id: string;
  readonly source: 'manager-members-enquiries';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerMembersEnquiriesToRag(item: unknown, index = 0): ManagerMembersEnquiriesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-members-enquiries-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-members-enquiries',
    title,
    summary: 'manager-members-enquiries record ' + title,
    metadata,
  };
}

export function mapManagerMembersEnquiriesListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerMembersEnquiriesToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerMembersEnquiriesToRag(item, idx))
      : mapManagerMembersEnquiriesToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerMembersEnquiriesToRag(payload, 0);
}
