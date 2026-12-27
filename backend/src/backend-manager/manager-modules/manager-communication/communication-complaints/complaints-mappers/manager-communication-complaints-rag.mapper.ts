// RESPONSIBILITY: AI/RAG structured projection mapper for manager-communication-complaints (Rule 117).
// FLOW: ManagerCommunicationComplaintsQueryController -> manager-communication-complaints-rag.mapper.ts -> PII-stripped RAG output

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerCommunicationComplaintsRagDocument {
  readonly id: string;
  readonly source: 'manager-communication-complaints';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'studentPhone', 'student_phone', 'studentName', 'student_name', 'student', 'name',
  'smartId', 'smart_id', 'memberCode', 'member_code', 'memberId', 'member_id',
  'seatNumber', 'seat_number', 'branchId', 'branch_id',
  'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'libraryId', 'library_id',
]);

/**
 * Projects a single complaint or member option into a token-lean, PII-stripped RAG document.
 */
export function mapManagerCommunicationComplaintsToRag(item: unknown, index = 0): ManagerCommunicationComplaintsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v);
  }
  const id = typeof rec.id === 'string' ? rec.id : `manager-communication-complaints-${String(index)}`;
  const title =
    (typeof rec.subject === 'string' && rec.subject) ||
    (typeof rec.status === 'string' && rec.status) ||
    id;
  const statusPart = typeof rec.status === 'string' ? ` (${rec.status})` : '';
  return {
    id,
    source: 'manager-communication-complaints',
    title,
    summary: `complaint ${title}${statusPart}`,
    metadata,
  };
}

/**
 * Projects a list, single item, or ApiSuccess envelope into RAG projection format.
 */
export function mapManagerCommunicationComplaintsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerCommunicationComplaintsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerCommunicationComplaintsToRag(item, idx))
      : mapManagerCommunicationComplaintsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerCommunicationComplaintsToRag(payload, 0);
}
