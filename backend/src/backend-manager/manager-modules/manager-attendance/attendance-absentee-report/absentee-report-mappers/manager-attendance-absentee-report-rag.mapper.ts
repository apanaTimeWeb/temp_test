// RESPONSIBILITY: AI/RAG structured projection mapper for manager-attendance-absentee-report (Rule 117).
// FLOW: ManagerAttendanceAbsenteeReportQueryController -> manager-attendance-absentee-report-rag.mapper.ts -> PII-stripped RAG output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerAttendanceAbsenteeReportRagDocument {
  readonly id: string;
  readonly source: 'manager-attendance-absentee-report';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'parentPhone', 'parent_phone', 'parentEmail', 'parent_email',
  'name', 'smartId', 'smart_id', 'memberId', 'member_id', 'branchId', 'branch_id',
  'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'libraryId', 'library_id',
]);

/**
 * Projects a single absentee report row into a token-lean, PII-stripped RAG document.
 */
export function mapManagerAttendanceAbsenteeReportToRag(item: unknown, index = 0): ManagerAttendanceAbsenteeReportRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v, 5, new Set(Array.from(PII_KEYS, (x) => x.toLowerCase())));
  }
  const id = sanitizeRagId(rec.id, `manager-attendance-absentee-report-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.daysAbsent === 'number' ? `${rec.daysAbsent}d absent` : '') ||
    id);
  const days = typeof rec.daysAbsent === 'number' ? ` (${rec.daysAbsent}d absent)` : '';
  return {
    id,
    source: 'manager-attendance-absentee-report',
    title,
    summary: `absentee member ${title}${days}`,
    metadata,
  };
}

/**
 * Projects a list, single item, or ApiSuccess envelope into RAG projection format.
 */
export function mapManagerAttendanceAbsenteeReportListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerAttendanceAbsenteeReportToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerAttendanceAbsenteeReportToRag(item, idx))
      : mapManagerAttendanceAbsenteeReportToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerAttendanceAbsenteeReportToRag(payload, 0);
}
