// RESPONSIBILITY: AI/RAG structured projection mapper for admin-members-enquiries (Rule 117).
// FLOW: AdminMembersEnquiriesCommandController | AdminMembersEnquiriesQueryController -> admin-members-enquiries-rag.mapper.ts -> mapped output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminMembersEnquiriesRagDocument {
  readonly id: string;
  readonly source: 'admin-members-enquiries';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'name', 'studentname', 'student_name', 'email', 'phone', 'mobile',
  'parentphone', 'parent_phone', 'parentemail', 'parent_email',
  'address', 'dob', 'documents', 'notes', 'lostreason', 'lost_reason',
  'handledby', 'handled_by', 'bystaff', 'by_staff_name',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'convertedmemberid', 'converted_member_id', 'followups', 'follow_ups',
  'password', 'passwordhash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactRagInlinePii(value);
  if (Array.isArray(value)) return value.map((item) => scrubRagValue(item, depth + 1));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
        out[k] = scrubRagValue(scrubRagPayload(v, 5, PII_KEYS_LOWER), depth + 1);
      }
    }
    return out;
  }
  return value;
}

export function mapAdminMembersEnquiriesToRag(item: unknown, index = 0): AdminMembersEnquiriesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, 'admin-members-enquiries-' + String(index));
  const title =
    redactRagInlinePii((typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id);
  return {
    id,
    source: 'admin-members-enquiries',
    title,
    summary: 'admin-members-enquiries record ' + title,
    metadata,
  };
}

export function mapAdminMembersEnquiriesListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminMembersEnquiriesToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminMembersEnquiriesToRag(item, idx))
      : mapAdminMembersEnquiriesToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminMembersEnquiriesToRag(payload, 0);
}
