// RESPONSIBILITY: AI/RAG structured projection mapper for admin-settings-support (Rule 117).
// FLOW: AdminSettingsSupportQueryController -> admin-settings-support-rag.mapper.ts -> mapped output

export interface AdminSettingsSupportRagDocument {
  readonly id: string;
  readonly source: 'admin-settings-support';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'contactEmail', 'contact_email', 'userEmail', 'user_email',
  'actorEmail', 'actor_email', 'requesterEmail',
  'phone', 'mobile', 'phoneNumber', 'mobileNumber', 'contactPhone', 'contact_phone',
  'libraryId', 'library_id', 'branchId', 'branch_id', 'tenantId', 'tenant_id',
  'userId', 'user_id', 'memberId', 'member_id', 'assigneeId', 'assignee_id',
  'messages', 'description', 'body', 'notes', 'internalNotes', 'attachments',
  'ipAddress', 'ip_address',
  'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapAdminSettingsSupportToRag(item: unknown, index = 0): AdminSettingsSupportRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'admin-settings-support-' + String(index);
  const title =
    (typeof rec.subject === 'string' && rec.subject) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.ticketCode === 'string' && rec.ticketCode) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-settings-support',
    title,
    summary: 'admin-settings-support record ' + title,
    metadata,
  };
}

export function mapAdminSettingsSupportListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminSettingsSupportToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminSettingsSupportToRag(item, idx))
      : mapAdminSettingsSupportToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminSettingsSupportToRag(payload, 0);
}
