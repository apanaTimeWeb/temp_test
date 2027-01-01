// RESPONSIBILITY: AI/RAG structured projection mapper stripping all PII and preserving envelope (Rule 117).
// FLOW: QueryController -> manager-members-enquiries-rag.mapper.ts -> RAG response envelope

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerMembersEnquiriesRagDocument {
  readonly id: string;
  readonly source: 'manager-members-enquiries';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'name', 'studentname', 'student_name', 'smartid', 'smart_id',
  'notes', 'lostreason', 'lost_reason', 'handledby', 'handled_by',
  'bystaff', 'bystaffname', 'by_staff', 'by_staff_name', 'remark', 'followups', 'follow_ups',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'convertedmemberid', 'converted_member_id',
  'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'address',
]);

function deepScrubEnquiryRag(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactRagInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((entry) => deepScrubEnquiryRag(entry, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = deepScrubEnquiryRag(scrubRagPayload(v), depth + 1);
    }
  }
  return out;
}

export function mapManagerMembersEnquiriesToRag(
  item: unknown,
  index = 0,
): ManagerMembersEnquiriesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = deepScrubEnquiryRag(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-members-enquiries-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.source === 'string' && rec.source.trim()) ||
    (typeof rec.status === 'string' && rec.status.trim()) ||
    id);
  return {
    id,
    source: 'manager-members-enquiries',
    title,
    summary: `manager-members-enquiries record ${title}`,
    metadata,
  };
}

export function mapManagerMembersEnquiriesListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerMembersEnquiriesToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerMembersEnquiriesToRag(item, idx))
      : mapManagerMembersEnquiriesToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerMembersEnquiriesToRag(payload, 0);
}
