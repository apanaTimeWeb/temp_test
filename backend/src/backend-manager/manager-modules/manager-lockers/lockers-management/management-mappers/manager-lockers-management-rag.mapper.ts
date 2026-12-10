// RESPONSIBILITY: AI/RAG structured projection mapper for manager-lockers-management (Rule 117).
// FLOW: ManagerLockersManagementCommandController | ManagerLockersManagementQueryController -> manager-lockers-management-rag.mapper.ts -> mapped output

export interface ManagerLockersManagementRagDocument {
  readonly id: string;
  readonly source: 'manager-lockers-management';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerLockersManagementToRag(item: unknown, index = 0): ManagerLockersManagementRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-lockers-management-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-lockers-management',
    title,
    summary: 'manager-lockers-management record ' + title,
    metadata,
  };
}

export function mapManagerLockersManagementListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerLockersManagementToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerLockersManagementToRag(item, idx))
      : mapManagerLockersManagementToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerLockersManagementToRag(payload, 0);
}
