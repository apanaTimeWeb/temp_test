// RESPONSIBILITY: AI/RAG structured projection mapper stripping PII for manager-communication-whatsapp-logs (Rule 117).
// FLOW: QueryController -> manager-communication-whatsapp-logs-rag.mapper.ts -> envelope-preserving RAG response

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerCommunicationWhatsappLogsRagDocument {
  readonly id: string;
  readonly source: 'manager-communication-whatsapp-logs';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'phone',
  'mobile',
  'recipientPhone',
  'recipient_phone',
  'studentName',
  'student_name',
  'student',
  'name',
  'title',
  'messageContent',
  'message_content',
  'message',
  'libraryId',
  'library_id',
  'branchId',
  'branch_id',
  'memberId',
  'member_id',
  'templateId',
  'template_id',
  'parentPhone',
  'parent_phone',
  'parentEmail',
  'parent_email',
  'password',
  'passwordHash',
  'token',
  'secret',
  'otp',
  'aadhaar',
  'pan',
  'address',
]);

export function mapManagerCommunicationWhatsappLogsToRag(
  item: unknown,
  index = 0,
): ManagerCommunicationWhatsappLogsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v);
  }
  const id = typeof rec.id === 'string' && rec.id.trim()
    ? rec.id
    : `manager-communication-whatsapp-logs-${String(index)}`;
  const rawTitle =
    (typeof rec.messageType === 'string' && rec.messageType.trim()) ||
    (typeof rec.status === 'string' && rec.status.trim()) ||
    id;
  return {
    id,
    source: 'manager-communication-whatsapp-logs',
    title: rawTitle,
    summary: `manager-communication-whatsapp-logs record ${rawTitle}`,
    metadata,
  };
}

export function mapManagerCommunicationWhatsappLogsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerCommunicationWhatsappLogsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerCommunicationWhatsappLogsToRag(item, idx))
      : mapManagerCommunicationWhatsappLogsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerCommunicationWhatsappLogsToRag(payload, 0);
}
