// RESPONSIBILITY: AI/RAG structured projection mapper with strict PII & message redaction (Rule 117).
// FLOW: AdminCommunicationWhatsappLogsQueryController -> rag.mapper.ts -> RAG output

export interface AdminCommunicationWhatsappLogsRagDocument {
  readonly id: string;
  readonly source: 'admin-communication-whatsapp-logs';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'phone',
  'mobile',
  'password',
  'passwordHash',
  'token',
  'secret',
  'otp',
  'aadhaar',
  'pan',
  'recipientPhone',
  'studentName',
  'memberId',
  'messageContent',
  'recipient_phone',
  'student_name',
  'member_id',
  'message_content',
]);

export function mapAdminCommunicationWhatsappLogsToRag(item: unknown, index = 0): AdminCommunicationWhatsappLogsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : `admin-communication-whatsapp-logs-${String(index)}`;
  const title =
    (typeof rec.messageType === 'string' && rec.messageType) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    id;
  return {
    id,
    source: 'admin-communication-whatsapp-logs',
    title,
    summary: `admin-communication-whatsapp-logs record ${title}`,
    metadata,
  };
}

export function mapAdminCommunicationWhatsappLogsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminCommunicationWhatsappLogsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminCommunicationWhatsappLogsToRag(item, idx))
      : mapAdminCommunicationWhatsappLogsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminCommunicationWhatsappLogsToRag(payload, 0);
}
