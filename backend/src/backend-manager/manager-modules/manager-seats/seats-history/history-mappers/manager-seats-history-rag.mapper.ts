// RESPONSIBILITY: Envelope-preserving AI/RAG mapper stripping member PII (Rule 117).
// FLOW: controller -> manager-seats-history-rag.mapper.ts -> RAG response envelope

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerSeatsHistoryRagDocument {
  readonly id: string;
  readonly source: 'manager-seats-history';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'studentName', 'name', 'smartId',
  'memberId', 'member_id', 'branchId', 'branch_id',
  'libraryId', 'library_id', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'address',
]);

export function mapManagerSeatsHistoryToRag(
  item: unknown,
  index = 0,
): ManagerSeatsHistoryRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v, 5, new Set(Array.from(PII_KEYS, (x) => x.toLowerCase())));
  }
  const id = sanitizeRagId(rec.id, `manager-seats-history-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.seatNo === 'string' && rec.seatNo.trim()) ||
    (typeof rec.status === 'string' && rec.status.trim()) ||
    id);
  return {
    id,
    source: 'manager-seats-history',
    title,
    summary: `manager-seats-history record ${title}`,
    metadata,
  };
}

export function mapManagerSeatsHistoryListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerSeatsHistoryToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerSeatsHistoryToRag(item, idx))
      : mapManagerSeatsHistoryToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerSeatsHistoryToRag(payload, 0);
}
