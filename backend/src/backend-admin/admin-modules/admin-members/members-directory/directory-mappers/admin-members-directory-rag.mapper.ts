// RESPONSIBILITY: AI/RAG structured projection mapper for admin-members-directory (Rule 117).
// FLOW: AdminMembersDirectoryCommandController | AdminMembersDirectoryQueryController -> admin-members-directory-rag.mapper.ts -> mapped output

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminMembersDirectoryRagDocument {
  readonly id: string;
  readonly source: 'admin-members-directory';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'id', 'name', 'studentname', 'student_name', 'membercode', 'member_code', 'smartid', 'smart_id',
  'email', 'phone', 'mobile', 'parentphone', 'parent_phone', 'parentemail', 'parent_email',
  'address', 'dob', 'documents', 'photourl', 'photo_url', 'photostoragekey', 'photo_storage_key',
  'masteruserid', 'master_user_id', 'libraryid', 'library_id', 'memberid', 'member_id',
  'branch', 'branchid', 'branch_id', 'branchname', 'branch_name', 'libraryname', 'library_name',
  'tenantid', 'tenant_id', 'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'totalpaidminor', 'total_paid_minor', 'duefeeminor', 'due_fee_minor', 'amountminor', 'amount_minor',
]);

const ISO_DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}(?:[T\s]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;

function redactInlinePii(text: string): string {
  if (ISO_DATE_ONLY_RE.test(text.trim())) return text;
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]')
    .replace(/(?<!\d)(?:\+?\d[\d\s()]{7,}\d|\+\d{1,3}[-\s]?\d{3,5}[-\s]?\d{4,6}|\d{3}-\d{3}-\d{4})(?!\d)/g, '[REDACTED_PHONE]');
}

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactInlinePii(value);
  if (Array.isArray(value)) return value.map((item) => scrubRagValue(item, depth + 1));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
        out[k] = scrubRagValue(scrubRagPayload(v), depth + 1);
      }
    }
    return out;
  }
  return value;
}

export function mapAdminMembersDirectoryToRag(item: unknown, index = 0): AdminMembersDirectoryRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = `admin-members-directory-${String(index)}`;
  const rawTitle =
    (typeof rec.status === 'string' && `Member (${rec.status})`) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  const title = redactInlinePii(rawTitle);
  return {
    id,
    source: 'admin-members-directory',
    title,
    summary: 'admin-members-directory record ' + title,
    metadata,
  };
}

export function mapAdminMembersDirectoryListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminMembersDirectoryToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminMembersDirectoryToRag(item, idx))
      : mapAdminMembersDirectoryToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminMembersDirectoryToRag(payload, 0);
}
