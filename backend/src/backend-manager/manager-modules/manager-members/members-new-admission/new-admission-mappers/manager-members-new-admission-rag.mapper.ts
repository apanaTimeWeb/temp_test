// RESPONSIBILITY: Envelope-preserving AI/RAG mapper stripping member and referrer PII (Rule 117).
// FLOW: QueryController -> manager-members-new-admission-rag.mapper.ts -> RAG response envelope

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerMembersNewAdmissionRagDocument {
  readonly id: string;
  readonly source: 'manager-members-new-admission';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'name', 'studentName', 'smartId', 'parentPhone', 'parentEmail',
  'referrers', 'libraryId', 'library_id', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'address',
]);

export function mapManagerMembersNewAdmissionToRag(
  item: unknown,
  index = 0,
): ManagerMembersNewAdmissionRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v);
  }
  const id = typeof rec.id === 'string' && rec.id.trim()
    ? rec.id
    : `manager-members-new-admission-${String(index)}`;
  const title =
    (typeof rec.code === 'string' && rec.code.trim()) ||
    (typeof rec.status === 'string' && rec.status.trim()) ||
    id;
  return {
    id,
    source: 'manager-members-new-admission',
    title,
    summary: `manager-members-new-admission record ${title}`,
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
