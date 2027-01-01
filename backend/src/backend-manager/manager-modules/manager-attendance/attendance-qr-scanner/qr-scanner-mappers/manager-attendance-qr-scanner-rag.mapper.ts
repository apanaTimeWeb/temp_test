// RESPONSIBILITY: AI/RAG structured projection mapper for manager-attendance-qr-scanner (Rule 117).
// FLOW: ManagerAttendanceQrScannerQueryController -> manager-attendance-qr-scanner-rag.mapper.ts -> PII-stripped RAG output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerAttendanceQrScannerRagDocument {
  readonly id: string;
  readonly source: 'manager-attendance-qr-scanner';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'studentName', 'student_name', 'name',
  'smartId', 'smart_id', 'memberCode', 'member_code', 'memberId', 'member_id',
  'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryId', 'library_id', 'branchId', 'branch_id',
]);

/**
 * Projects a single QR scan record into a token-lean, PII-stripped RAG document.
 */
export function mapManagerAttendanceQrScannerToRag(item: unknown, index = 0): ManagerAttendanceQrScannerRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v, 5, new Set(Array.from(PII_KEYS, (x) => x.toLowerCase())));
  }
  const id = sanitizeRagId(rec.id, `manager-attendance-qr-scanner-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.attendanceDate === 'string' && rec.attendanceDate) ||
    (typeof rec.action === 'string' && rec.action) ||
    id);
  const actionPart = typeof rec.action === 'string' ? ` (${rec.action})` : '';
  return {
    id,
    source: 'manager-attendance-qr-scanner',
    title,
    summary: `QR scan ${title}${actionPart}`,
    metadata,
  };
}

/**
 * Projects a list, single item, or ApiSuccess envelope into RAG projection format.
 */
export function mapManagerAttendanceQrScannerListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerAttendanceQrScannerToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerAttendanceQrScannerToRag(item, idx))
      : mapManagerAttendanceQrScannerToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerAttendanceQrScannerToRag(payload, 0);
}
