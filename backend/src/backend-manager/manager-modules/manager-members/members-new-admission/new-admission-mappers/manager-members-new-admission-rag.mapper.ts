// RESPONSIBILITY: AI/RAG structured projection mapper for manager-members-new-admission (Rule 117).
// FLOW: ManagerMembersNewAdmissionCommandController | ManagerMembersNewAdmissionQueryController -> manager-members-new-admission-rag.mapper.ts -> mapped output

export interface ManagerMembersNewAdmissionRagDocument {
  readonly id: string;
  readonly source: 'manager-members-new-admission';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerMembersNewAdmissionToRag(item: unknown, index = 0): ManagerMembersNewAdmissionRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-members-new-admission-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-members-new-admission',
    title,
    summary: 'manager-members-new-admission record ' + title,
    metadata,
  };
}

export function mapManagerMembersNewAdmissionListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerMembersNewAdmissionToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerMembersNewAdmissionToRag(item, idx))
      : mapManagerMembersNewAdmissionToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerMembersNewAdmissionToRag(payload, 0);
}
