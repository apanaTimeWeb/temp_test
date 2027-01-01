// RESPONSIBILITY: AI/RAG structured projection mapper stripping all PII and preserving envelope (Rule 117).
// FLOW: QueryController -> manager-members-directory-rag.mapper.ts -> RAG response envelope

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerMembersDirectoryRagDocument {
  readonly id: string;
  readonly source: 'manager-members-directory';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'id', 'email', 'phone', 'mobile', 'name', 'studentname', 'student_name',
  'branch', 'branchname', 'branch_name', 'libraryname', 'library_name',
  'smartid', 'smart_id', 'membercode', 'member_code',
  'address', 'dob', 'college', 'remarks', 'floor',
  'guardian', 'guardianname', 'guardian_name',
  'parentemail', 'parent_email', 'parentphone', 'parent_phone',
  'emergencycontact', 'emergency_contact',
  'referredby', 'referred_by', 'referredbyname', 'referred_by_name',
  'photourl', 'photo_url', 'photostoragekey', 'photo_storage_key',
  'documents', 'additionalshiftids', 'additional_shift_ids',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'tenantid', 'tenant_id',
  'memberid', 'member_id', 'userid', 'user_id', 'staffid', 'staff_id',
  'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

const ISO_DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}(?:[T\s]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;

function redactInlinePii(text: string): string { return redactRagInlinePii(text); }

function deepScrubDirectoryRag(value: unknown, depth = 0): unknown {
  if (depth > 6) return undefined;
  if (typeof value === 'string') return redactInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((entry) => deepScrubDirectoryRag(entry, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = deepScrubDirectoryRag(scrubRagPayload(v), depth + 1);
    }
  }
  return out;
}

export function mapManagerMembersDirectoryToRag(
  item: unknown,
  index = 0,
): ManagerMembersDirectoryRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = deepScrubDirectoryRag(rec) as Record<string, unknown>;
  const id = `manager-members-directory-${String(index)}`;
  const rawTitle =
    (typeof rec.type === 'string' && rec.type.trim()) ||
    (typeof rec.status === 'string' && rec.status.trim()) ||
    id;
  const title = redactInlinePii(rawTitle);
  return {
    id,
    source: 'manager-members-directory',
    title,
    summary: `manager-members-directory record ${title}`,
    metadata,
  };
}

export function mapManagerMembersDirectoryListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerMembersDirectoryToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerMembersDirectoryToRag(item, idx))
      : mapManagerMembersDirectoryToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerMembersDirectoryToRag(payload, 0);
}
