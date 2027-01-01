// RESPONSIBILITY: AI/RAG structured projection mapper for manager-attendance-daily (Rule 117).
// FLOW: ManagerAttendanceDailyQueryController -> manager-attendance-daily-rag.mapper.ts -> PII-stripped RAG output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerAttendanceDailyRagDocument {
  readonly id: string;
  readonly source: 'manager-attendance-daily';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'parentPhone', 'parentEmail', 'student', 'studentName', 'student_name', 'name',
  'smartId', 'smart_id', 'memberCode', 'member_code', 'memberId', 'member_id', 'address',
  'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryId', 'library_id', 'branchId', 'branch_id',
]);

/**
 * Projects a single daily attendance record into a token-lean, PII-stripped RAG document.
 */
export function mapManagerAttendanceDailyToRag(item: unknown, index = 0): ManagerAttendanceDailyRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v, 5, new Set(Array.from(PII_KEYS, (x) => x.toLowerCase())));
  }
  const id = sanitizeRagId(rec.id, `manager-attendance-daily-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.date === 'string' && rec.date) ||
    (typeof rec.status === 'string' && rec.status) ||
    id);
  const statusPart = typeof rec.status === 'string' ? ` (${rec.status})` : '';
  return {
    id,
    source: 'manager-attendance-daily',
    title,
    summary: `daily attendance ${title}${statusPart}`,
    metadata,
  };
}

/**
 * Projects a list, single item, or ApiSuccess envelope into RAG projection format.
 */
export function mapManagerAttendanceDailyListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerAttendanceDailyToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerAttendanceDailyToRag(item, idx))
      : mapManagerAttendanceDailyToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerAttendanceDailyToRag(payload, 0);
}
