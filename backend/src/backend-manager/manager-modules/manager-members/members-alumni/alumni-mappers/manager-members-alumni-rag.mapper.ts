// RESPONSIBILITY: AI/RAG structured projection mapper stripping PII and preserving envelope (Rule 117).
// FLOW: QueryController -> manager-members-alumni-rag.mapper.ts -> RAG response envelope

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerMembersAlumniRagDocument {
  readonly id: string;
  readonly source: 'manager-members-alumni';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'name', 'studentname', 'student_name',
  'smartid', 'smart_id', 'membercode', 'member_code', 'memberid', 'member_id',
  'testimonial', 'designation', 'photourl', 'photo_url', 'photostoragekey', 'photo_storage_key',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'tenantid', 'tenant_id',
  'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'address',
]);

function deepScrubAlumniRag(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactRagInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((entry) => deepScrubAlumniRag(entry, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = deepScrubAlumniRag(scrubRagPayload(v), depth + 1);
    }
  }
  return out;
}

export function mapManagerMembersAlumniToRag(
  item: unknown,
  index = 0,
): ManagerMembersAlumniRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = deepScrubAlumniRag(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-members-alumni-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.exam === 'string' && rec.exam.trim()) ||
    (typeof rec.currentStatus === 'string' && rec.currentStatus.trim()) ||
    id);
  return {
    id,
    source: 'manager-members-alumni',
    title,
    summary: `manager-members-alumni record ${title}`,
    metadata,
  };
}

export function mapManagerMembersAlumniListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerMembersAlumniToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerMembersAlumniToRag(item, idx))
      : mapManagerMembersAlumniToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerMembersAlumniToRag(payload, 0);
}
