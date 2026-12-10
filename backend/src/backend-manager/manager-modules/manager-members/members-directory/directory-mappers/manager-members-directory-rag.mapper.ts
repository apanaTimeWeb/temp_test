// RESPONSIBILITY: AI/RAG structured projection mapper for manager-members-directory (Rule 117).
// FLOW: ManagerMembersDirectoryCommandController | ManagerMembersDirectoryQueryController -> manager-members-directory-rag.mapper.ts -> mapped output

export interface ManagerMembersDirectoryRagDocument {
  readonly id: string;
  readonly source: 'manager-members-directory';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerMembersDirectoryToRag(item: unknown, index = 0): ManagerMembersDirectoryRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-members-directory-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-members-directory',
    title,
    summary: 'manager-members-directory record ' + title,
    metadata,
  };
}

export function mapManagerMembersDirectoryListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerMembersDirectoryToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerMembersDirectoryToRag(item, idx))
      : mapManagerMembersDirectoryToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerMembersDirectoryToRag(payload, 0);
}
