// RESPONSIBILITY: AI/RAG structured projection mapper for admin-lockers-matrix (Rule 117).
// FLOW: AdminLockersMatrixQueryController -> admin-lockers-matrix-rag.mapper.ts -> PII-redacted output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminLockersMatrixRagDocument {
  readonly id: string;
  readonly source: 'admin-lockers-matrix';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'studentname', 'studentphone', 'studentemail', 'name',
  'smartid', 'smart_id', 'allottedbymanager', 'allotted_by_manager', 'allottedbystaffid', 'allotted_by_staff_id', 'student_name', 'student_phone',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'allottedmemberid', 'allotted_member_id', 'memberid', 'member_id',
  'notes', 'keynumber', 'key_number',
  'password', 'passwordhash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'phone_number', 'mobile_number', 'password_hash', 'full_name', 'actor_name', 'actorid', 'actor_id',
]);
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_RE = /(?:\+?\d[\d\s-]{8,14}\d)/g;

function redactRagString(value: string): string {
  return value.replace(EMAIL_RE, '[REDACTED_EMAIL]').replace(PHONE_RE, '[REDACTED_PHONE]');
}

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

export function mapAdminLockersMatrixToRag(item: unknown, index = 0): AdminLockersMatrixRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `admin-lockers-matrix-${String(index)}`);
  const rawTitle =
    (typeof rec.lockerCode === 'string' && rec.lockerCode) ||
    (typeof rec.locker_code === 'string' && rec.locker_code) ||
    (typeof rec.title === 'string' && rec.title) ||
    id;
  const title =
    redactRagInlinePii(redactRagString(rawTitle));
  return {
    id,
    source: 'admin-lockers-matrix',
    title,
    summary: `admin-lockers-matrix record ${title}`,
    metadata,
  };
}

export function mapAdminLockersMatrixListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminLockersMatrixToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminLockersMatrixToRag(item, idx))
      : mapAdminLockersMatrixToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminLockersMatrixToRag(payload, 0);
}
