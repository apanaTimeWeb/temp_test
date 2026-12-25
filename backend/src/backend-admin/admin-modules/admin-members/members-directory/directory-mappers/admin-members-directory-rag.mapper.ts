// RESPONSIBILITY: AI/RAG structured projection mapper for admin-members-directory (Rule 117).
// FLOW: AdminMembersDirectoryCommandController | AdminMembersDirectoryQueryController -> admin-members-directory-rag.mapper.ts -> mapped output

export interface AdminMembersDirectoryRagDocument {
  readonly id: string;
  readonly source: 'admin-members-directory';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'name', 'email', 'phone', 'mobile', 'parentPhone', 'parentEmail', 'address', 'dob', 'documents', 'masterUserId', 'master_user_id', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'totalPaidMinor', 'total_paid_minor', 'dueFeeMinor', 'due_fee_minor', 'amountMinor', 'amount_minor',
]);

export function mapAdminMembersDirectoryToRag(item: unknown, index = 0): AdminMembersDirectoryRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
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
