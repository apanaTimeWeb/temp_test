// RESPONSIBILITY: PII-free AI/RAG structured projection mapper for manager-seats-matrix (Rule 117).
// FLOW: ManagerSeatsMatrixQueryController -> manager-seats-matrix-rag.mapper.ts -> envelope-preserving output

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerSeatsMatrixRagDocument {
  readonly id: string;
  readonly source: 'manager-seats-matrix';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const REDACTED_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'student', 'studentName', 'student_name', 'smartId', 'smart_id', 'memberCode', 'member_code',
  'memberId', 'member_id', 'branchId', 'branch_id',
  'libraryId', 'library_id', 'parentPhone', 'parentEmail',
]);

export function mapManagerSeatsMatrixToRag(item: unknown, index = 0): ManagerSeatsMatrixRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!REDACTED_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v);
  }
  const id = typeof rec.uuid === 'string'
    ? rec.uuid
    : typeof rec.id === 'string'
      ? rec.id
      : `manager-seats-matrix-${String(index)}`;
  const title =
    (typeof rec.seatNo === 'string' && rec.seatNo) ||
    (typeof rec.id === 'string' && rec.id) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-seats-matrix',
    title,
    summary: `manager-seats-matrix record ${title}`,
    metadata,
  };
}

export function mapManagerSeatsMatrixListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerSeatsMatrixToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerSeatsMatrixToRag(item, idx))
      : mapManagerSeatsMatrixToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerSeatsMatrixToRag(payload, 0);
}
