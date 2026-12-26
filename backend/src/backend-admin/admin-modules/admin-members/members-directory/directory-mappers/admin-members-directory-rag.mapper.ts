// RESPONSIBILITY: AI/RAG structured projection mapper for admin-members-directory (Rule 117).
// FLOW: AdminMembersDirectoryCommandController | AdminMembersDirectoryQueryController -> admin-members-directory-rag.mapper.ts -> mapped output

export interface AdminMembersDirectoryRagDocument {
  readonly id: string;
  readonly source: 'admin-members-directory';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'name', 'studentname', 'student_name', 'email', 'phone', 'mobile',
  'parentphone', 'parent_phone', 'parentemail', 'parent_email',
  'address', 'dob', 'documents', 'photourl', 'photo_url',
  'masteruserid', 'master_user_id', 'libraryid', 'library_id',
  'branchid', 'branch_id', 'branchname', 'branch_name',
  'tenantid', 'tenant_id', 'password', 'passwordhash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'totalpaidminor', 'total_paid_minor', 'duefeeminor', 'due_fee_minor', 'amountminor', 'amount_minor',
]);

function scrubRagValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => scrubRagValue(item));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (!PII_KEYS_LOWER.has(k.toLowerCase())) out[k] = scrubRagValue(v);
    }
    return out;
  }
  return value;
}

export function mapAdminMembersDirectoryToRag(item: unknown, index = 0): AdminMembersDirectoryRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = typeof rec.id === 'string' ? rec.id : 'admin-members-directory-' + String(index);
  const title =
    (typeof rec.memberCode === 'string' && rec.memberCode.trim()) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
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
