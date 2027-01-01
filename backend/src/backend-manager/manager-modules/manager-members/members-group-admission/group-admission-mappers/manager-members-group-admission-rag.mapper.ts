// RESPONSIBILITY: Envelope-preserving AI/RAG mapper stripping coordinator and member PII (Rule 117).
// FLOW: QueryController -> manager-members-group-admission-rag.mapper.ts -> RAG response envelope

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerMembersGroupAdmissionRagDocument {
  readonly id: string;
  readonly source: 'manager-members-group-admission';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'coordinatorName', 'coordinatorPhone', 'coordinator_name', 'coordinator_phone',
  'members', 'name', 'studentName', 'smartId', 'libraryId', 'library_id',
  'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'address',
]);

export function mapManagerMembersGroupAdmissionToRag(
  item: unknown,
  index = 0,
): ManagerMembersGroupAdmissionRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v, 5, new Set(Array.from(PII_KEYS, (x) => x.toLowerCase())));
  }
  const id = sanitizeRagId(rec.id, `manager-members-group-admission-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.groupName === 'string' && rec.groupName.trim()) ||
    (typeof rec.status === 'string' && rec.status.trim()) ||
    id);
  return {
    id,
    source: 'manager-members-group-admission',
    title,
    summary: `manager-members-group-admission record ${title}`,
    metadata,
  };
}

export function mapManagerMembersGroupAdmissionListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerMembersGroupAdmissionToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerMembersGroupAdmissionToRag(item, idx))
      : mapManagerMembersGroupAdmissionToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerMembersGroupAdmissionToRag(payload, 0);
}
