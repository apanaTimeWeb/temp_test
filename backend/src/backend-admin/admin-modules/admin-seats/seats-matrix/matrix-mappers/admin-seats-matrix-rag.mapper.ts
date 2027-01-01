// RESPONSIBILITY: AI/RAG structured projection mapper for admin-seats-matrix (Rule 117).
// FLOW: AdminSeatsMatrixCommandController | AdminSeatsMatrixQueryController -> admin-seats-matrix-rag.mapper.ts -> mapped output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminSeatsMatrixRagDocument {
  readonly id: string;
  readonly source: 'admin-seats-matrix';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'parentphone', 'parent_phone', 'parentemail', 'parent_email',
  'address', 'dob', 'documents', 'student', 'studentname', 'student_name', 'studentgender', 'student_gender', 'membername', 'member_name',
  'membercode', 'member_code', 'smartid', 'smart_id',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'memberid', 'member_id', 'currentmemberid', 'current_member_id', 'userid', 'user_id',
  'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'notes',
]);

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactRagInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => scrubRagValue(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = scrubRagValue(scrubRagPayload(v, 5, PII_KEYS_LOWER), depth + 1);
    }
  }
  return out;
}

export function mapAdminSeatsMatrixToRag(item: unknown, index = 0): AdminSeatsMatrixRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, 'admin-seats-matrix-' + String(index));
  const title =
    redactRagInlinePii((typeof rec.seatCode === 'string' && rec.seatCode) ||
    (typeof rec.seat_code === 'string' && rec.seat_code) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id);
  return {
    id,
    source: 'admin-seats-matrix',
    title,
    summary: 'admin-seats-matrix record ' + title,
    metadata,
  };
}

export function mapAdminSeatsMatrixListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminSeatsMatrixToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminSeatsMatrixToRag(item, idx))
      : mapAdminSeatsMatrixToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminSeatsMatrixToRag(payload, 0);
}
