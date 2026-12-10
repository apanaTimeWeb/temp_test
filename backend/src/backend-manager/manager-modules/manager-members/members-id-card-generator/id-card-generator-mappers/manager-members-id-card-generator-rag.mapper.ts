// RESPONSIBILITY: AI/RAG structured projection mapper for manager-members-id-card-generator (Rule 117).
// FLOW: ManagerMembersIdCardGeneratorCommandController | ManagerMembersIdCardGeneratorQueryController -> manager-members-id-card-generator-rag.mapper.ts -> mapped output

export interface ManagerMembersIdCardGeneratorRagDocument {
  readonly id: string;
  readonly source: 'manager-members-id-card-generator';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerMembersIdCardGeneratorToRag(item: unknown, index = 0): ManagerMembersIdCardGeneratorRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-members-id-card-generator-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-members-id-card-generator',
    title,
    summary: 'manager-members-id-card-generator record ' + title,
    metadata,
  };
}

export function mapManagerMembersIdCardGeneratorListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerMembersIdCardGeneratorToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerMembersIdCardGeneratorToRag(item, idx))
      : mapManagerMembersIdCardGeneratorToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerMembersIdCardGeneratorToRag(payload, 0);
}
