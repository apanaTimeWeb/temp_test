// RESPONSIBILITY: AI/RAG structured projection mapper for admin-members-blacklist (Rule 117).
// FLOW: AdminMembersBlacklistQueryController -> admin-members-blacklist-rag.mapper.ts -> PII-redacted output

export interface AdminMembersBlacklistRagDocument {
  readonly id: string;
  readonly source: 'admin-members-blacklist';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'phone',
  'mobile',
  'name',
  'studentName',
  'student_name',
  'studentPhone',
  'studentEmail',
  'memberId',
  'member_id',
  'libraryId',
  'library_id',
  'branchId',
  'branch_id',
  'branchName',
  'branch_name',
  'previousSeat',
  'previous_seat',
  'reason',
  'pardonReason',
  'pardon_reason',
  'incidentDetails',
  'incident_details',
  'incidentNotes',
  'incident_notes',
  'incidentLocation',
  'incident_location',
  'notes',
  'evidenceNotes',
  'blacklistedBy',
  'blacklisted_by',
  'pardonedBy',
  'pardoned_by',
  'firRefNo',
  'fir_ref_no',
  'password',
  'passwordHash',
  'token',
  'secret',
  'otp',
  'aadhaar',
  'pan',
]);

export function mapAdminMembersBlacklistToRag(item: unknown, index = 0): AdminMembersBlacklistRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : `admin-members-blacklist-${String(index)}`;
  const title =
    (typeof rec.title === 'string' && rec.title) ||
    id;
  return {
    id,
    source: 'admin-members-blacklist',
    title,
    summary: `admin-members-blacklist record ${title}`,
    metadata,
  };
}

export function mapAdminMembersBlacklistListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminMembersBlacklistToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminMembersBlacklistToRag(item, idx))
      : mapAdminMembersBlacklistToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminMembersBlacklistToRag(payload, 0);
}
