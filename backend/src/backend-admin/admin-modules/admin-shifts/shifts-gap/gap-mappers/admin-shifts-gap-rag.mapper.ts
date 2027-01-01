// RESPONSIBILITY: AI/RAG structured projection mapper for admin-shifts-gap (Rule 117).
// FLOW: AdminShiftsGapQueryController -> admin-shifts-gap-rag.mapper.ts -> mapped output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminShiftsGapRagDocument {
  readonly id: string;
  readonly source: 'admin-shifts-gap';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'contactemail', 'contact_email', 'useremail', 'user_email', 'actoremail', 'actor_email',
  'phone', 'mobile', 'phonenumber', 'phone_number', 'mobilenumber', 'mobile_number', 'contactphone', 'contact_phone',
  'ipaddress', 'ip_address', 'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'shiftid', 'shift_id', 'userid', 'user_id', 'actorid', 'actor_id', 'memberid', 'member_id',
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

export function mapAdminShiftsGapToRag(item: unknown, index = 0): AdminShiftsGapRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.shiftId ?? rec.id, 'admin-shifts-gap-' + String(index));
  const title =
    (typeof rec.shiftName === 'string' && rec.shiftName) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-shifts-gap',
    title,
    summary: 'admin-shifts-gap record ' + title,
    metadata,
  };
}

export function mapAdminShiftsGapListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminShiftsGapToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminShiftsGapToRag(item, idx))
      : mapAdminShiftsGapToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminShiftsGapToRag(payload, 0);
}
