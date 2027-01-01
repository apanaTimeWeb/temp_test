// RESPONSIBILITY: PII-free AI/RAG structured projection mapper for manager-seats-matrix (Rule 117).
// FLOW: ManagerSeatsMatrixQueryController -> manager-seats-matrix-rag.mapper.ts -> envelope-preserving output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerSeatsMatrixRagDocument {
  readonly id: string;
  readonly source: 'manager-seats-matrix';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const REDACTED_KEYS_LOWER = new Set([
  'id', 'uuid', 'email', 'phone', 'mobile', 'password', 'passwordhash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'student', 'studentname', 'student_name', 'studentgender', 'student_gender', 'smartid', 'smart_id',
  'membercode', 'member_code', 'memberid', 'member_id', 'branchid', 'branch_id',
  'libraryid', 'library_id', 'parentphone', 'parentemail',
]);

function deepScrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || value === undefined || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((item) => deepScrubRagValue(item, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!REDACTED_KEYS_LOWER.has(k.trim().toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = scrubRagPayload(deepScrubRagValue(v, depth + 1));
    }
  }
  return out;
}

export function mapManagerSeatsMatrixToRag(item: unknown, index = 0): ManagerSeatsMatrixRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = deepScrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.uuid ?? rec.id, `manager-seats-matrix-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.seatNo === 'string' && rec.seatNo) ||
    (typeof rec.code === 'string' && rec.code) ||
    id);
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
