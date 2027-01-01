// RESPONSIBILITY: AI/RAG structured projection mapper stripping PII and preserving envelope (Rule 117).
// FLOW: QueryController -> manager-lockers-management-rag.mapper.ts -> RAG response envelope

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerLockersManagementRagDocument {
  readonly id: string;
  readonly source: 'manager-lockers-management';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'id', 'uuid', 'email',
  'phone',
  'mobile',
  'name',
  'student',
  'studentName',
  'smartId',
  'memberId',
  'member_id',
  'branchId',
  'branch_id',
  'libraryId',
  'library_id',
  'password',
  'passwordHash',
  'token',
  'secret',
  'otp',
  'aadhaar',
  'pan',
  'address',
]);

export function mapManagerLockersManagementToRag(
  item: unknown,
  index = 0,
): ManagerLockersManagementRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v, 5, new Set(Array.from(PII_KEYS, (x) => x.toLowerCase())));
  }
  const id = sanitizeRagId(rec.uuid ?? rec.id, `manager-lockers-management-${String(index)}`);
  const rawTitle = (typeof rec.lockerCode === 'string' && rec.lockerCode.trim()) ||
    (typeof rec.status === 'string' && rec.status.trim()) ||
    id;
  const title = redactRagInlinePii(rawTitle);
  return {
    id,
    source: 'manager-lockers-management',
    title,
    summary: `manager-lockers-management record ${title}`,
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
