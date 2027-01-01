// RESPONSIBILITY: AI/RAG structured projection mapper for manager-accounting-seat-gap-report (Rule 117).
// FLOW: ManagerAccountingSeatGapReportQueryController -> manager-accounting-seat-gap-report-rag.mapper.ts -> sanitized RAG output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerAccountingSeatGapReportRagDocument {
  readonly id: string;
  readonly source: 'manager-accounting-seat-gap-report';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'name', 'leadname', 'lead_name', 'studentname', 'student_name',
  'enquiryname', 'enquiry_name', 'password', 'passwordhash', 'password_hash', 'token', 'secret',
  'otp', 'aadhaar', 'pan', 'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name',
  'tenantid', 'tenant_id', 'memberid', 'member_id', 'enquiryid', 'enquiry_id',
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

/**
 * Projects a single shift gap row or matching lead into a token-lean, PII-stripped RAG document.
 */
export function mapManagerAccountingSeatGapReportToRag(item: unknown, index = 0): ManagerAccountingSeatGapReportRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-accounting-seat-gap-report-${String(index)}`);
  const rawTitle =
    (typeof rec.shiftName === 'string' && rec.shiftName) ||
    (typeof rec.preferredShift === 'string' && rec.preferredShift) ||
    (typeof rec.title === 'string' && rec.title) ||
    id;
  const title = redactInlinePii(rawTitle);
  const timingPart = typeof rec.timing === 'string' ? ` (${rec.timing})` : '';
  return {
    id,
    source: 'manager-accounting-seat-gap-report',
    title,
    summary: `seat gap report ${title}${timingPart}`,
    metadata,
  };
}

/**
 * Projects a list, single item, or ApiSuccess envelope into RAG projection format.
 */
export function mapManagerAccountingSeatGapReportListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerAccountingSeatGapReportToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerAccountingSeatGapReportToRag(item, idx))
      : mapManagerAccountingSeatGapReportToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerAccountingSeatGapReportToRag(payload, 0);
}
