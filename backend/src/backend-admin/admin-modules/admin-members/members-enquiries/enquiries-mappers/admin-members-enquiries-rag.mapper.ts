// RESPONSIBILITY: AI/RAG structured projection mapper for admin-members-enquiries (Rule 117).
// FLOW: AdminMembersEnquiriesCommandController | AdminMembersEnquiriesQueryController -> admin-members-enquiries-rag.mapper.ts -> mapped output

export interface AdminMembersEnquiriesRagDocument {
  readonly id: string;
  readonly source: 'admin-members-enquiries';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'name', 'email', 'phone', 'mobile', 'parentPhone', 'parentEmail', 'address', 'dob', 'documents',
  'notes', 'lostReason', 'handledBy', 'libraryId', 'library_id', 'branchId', 'branch_id',
  'convertedMemberId', 'converted_member_id', 'followUps', 'follow_ups',
  'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapAdminMembersEnquiriesToRag(item: unknown, index = 0): AdminMembersEnquiriesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'admin-members-enquiries-' + String(index);
  const title =
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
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
