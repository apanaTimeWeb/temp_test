// RESPONSIBILITY: AI/RAG structured projection mapper for manager-communication-complaints (Rule 117).
// FLOW: ManagerCommunicationComplaintsQueryController -> manager-communication-complaints-rag.mapper.ts -> PII-stripped RAG output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerCommunicationComplaintsRagDocument {
  readonly id: string;
  readonly source: 'manager-communication-complaints';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'studentphone', 'student_phone', 'studentname', 'student_name', 'student', 'name',
  'smartid', 'smart_id', 'membercode', 'member_code', 'memberid', 'member_id',
  'seatnumber', 'seat_number', 'branchid', 'branch_id', 'branchname', 'branch_name',
  'description', 'resolvednote', 'resolved_note', 'resolvedby', 'resolved_by', 'notes',
  'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'libraryid', 'library_id',
]);

const redactInlinePii = (text: string): string => redactRagInlinePii(text);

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
 * Projects a single complaint or member option into a token-lean, PII-stripped RAG document.
 */
export function mapManagerCommunicationComplaintsToRag(item: unknown, index = 0): ManagerCommunicationComplaintsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-communication-complaints-${String(index)}`);
  const title = redactInlinePii(
    (typeof rec.subject === 'string' && rec.subject) ||
    (typeof rec.status === 'string' && rec.status) ||
    id,
  );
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
