// RESPONSIBILITY: AI/RAG structured projection mapper for admin-accounting-seat-gap-report (Rule 117).
// FLOW: AdminAccountingSeatGapReportQueryController -> admin-accounting-seat-gap-report-rag.mapper.ts -> sanitized output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminAccountingSeatGapReportRagDocument {
  readonly id: string;
  readonly source: 'admin-accounting-seat-gap-report';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordhash', 'token', 'accesstoken',
  'refreshtoken', 'secret', 'otp', 'aadhaar', 'pan', 'bankaccountnumber', 'ifsccode',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'seatid', 'seat_id', 'shiftid', 'shift_id', 'memberid', 'member_id', 'userid', 'user_id',
  'phone_number', 'mobile_number', 'password_hash', 'full_name', 'actor_name', 'actorid', 'actor_id',
  'studentname', 'student_name', 'leadname', 'lead_name', 'name',
]);

function redactInlinePii(text: string): string { return redactRagInlinePii(text); }

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return undefined;
  if (typeof value === 'string') return redactInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => scrubRagValue(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = scrubRagValue(scrubRagPayload(v), depth + 1);
    }
  }
  return out;
}

/** Projects a seat-gap report summary into a sanitized RAG document excluding PII and secrets. */
export function mapAdminAccountingSeatGapReportToRag(item: unknown, index = 0): AdminAccountingSeatGapReportRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(
    rec.id,
    `admin-accounting-seat-gap-report-${typeof rec.totalGapSeats === 'number' ? String(rec.totalGapSeats) : 'summary'}-${String(index)}`,
  );
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.totalGapSeats === 'number' && `Seat Gap Report (${rec.totalGapSeats} seats)`) ||
    id;
  return { id, source: 'admin-accounting-seat-gap-report', title, summary: 'admin-accounting-seat-gap-report record ' + title, metadata };
}

/** Projects a list, single item, or envelope payload into RAG format while stripping sensitive fields. */
export function mapAdminAccountingSeatGapReportListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminAccountingSeatGapReportToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminAccountingSeatGapReportToRag(item, idx))
      : mapAdminAccountingSeatGapReportToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminAccountingSeatGapReportToRag(payload, 0);
}
