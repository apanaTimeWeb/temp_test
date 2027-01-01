// RESPONSIBILITY: AI/RAG structured projection mapper for manager-attendance-monthly-history (Rule 117).
// FLOW: ManagerAttendanceMonthlyHistoryQueryController -> manager-attendance-monthly-history-rag.mapper.ts -> PII-stripped RAG output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerAttendanceMonthlyHistoryRagDocument {
  readonly id: string;
  readonly source: 'manager-attendance-monthly-history';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'parentPhone', 'parentEmail', 'student', 'studentName', 'student_name', 'name',
  'smartId', 'smart_id', 'memberCode', 'member_code', 'studentId', 'student_id', 'memberId', 'member_id', 'address',
  'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryId', 'library_id', 'branchId', 'branch_id',
]);

/**
 * Projects a single monthly attendance summary into a token-lean, PII-stripped RAG document.
 */
export function mapManagerAttendanceMonthlyHistoryToRag(item: unknown, index = 0): ManagerAttendanceMonthlyHistoryRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v, 5, new Set(Array.from(PII_KEYS, (x) => x.toLowerCase())));
  }
  const id = sanitizeRagId(rec.id, `manager-attendance-monthly-history-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.month === 'string' && rec.month) ||
    id);
  const rate = typeof rec.attendanceRate === 'number' ? ` (${rec.attendanceRate}%)` : '';
  return {
    id,
    source: 'manager-attendance-monthly-history',
    title,
    summary: `monthly attendance ${title}${rate}`,
    metadata,
  };
}

/**
 * Projects a list, single item, or ApiSuccess envelope into RAG projection format.
 */
export function mapManagerAttendanceMonthlyHistoryListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerAttendanceMonthlyHistoryToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerAttendanceMonthlyHistoryToRag(item, idx))
      : mapManagerAttendanceMonthlyHistoryToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerAttendanceMonthlyHistoryToRag(payload, 0);
}
