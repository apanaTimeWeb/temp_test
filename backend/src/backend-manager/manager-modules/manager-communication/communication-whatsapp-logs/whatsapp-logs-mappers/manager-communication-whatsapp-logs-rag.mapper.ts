// RESPONSIBILITY: AI/RAG structured projection mapper stripping PII for manager-communication-whatsapp-logs (Rule 117).
// FLOW: QueryController -> manager-communication-whatsapp-logs-rag.mapper.ts -> envelope-preserving RAG response

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerCommunicationWhatsappLogsRagDocument {
  readonly id: string;
  readonly source: 'manager-communication-whatsapp-logs';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'recipientphone', 'recipient_phone',
  'studentname', 'student_name', 'student', 'name', 'title',
  'messagecontent', 'message_content', 'message',
  'errormessage', 'error_message', 'providermessageid', 'provider_message_id',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name',
  'memberid', 'member_id', 'templateid', 'template_id',
  'parentphone', 'parent_phone', 'parentemail', 'parent_email',
  'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'address',
]);

const redactInlinePii = (text: string): string => redactRagInlinePii(text);

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return undefined;
  if (typeof value === 'string') return redactInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => scrubRagValue(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = scrubRagValue(scrubRagPayload(v), depth + 1);
    }
  }
  return out;
}

export function mapManagerCommunicationWhatsappLogsToRag(
  item: unknown,
  index = 0,
): ManagerCommunicationWhatsappLogsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-communication-whatsapp-logs-${String(index)}`);
  const rawTitle = redactInlinePii(
    (typeof rec.messageType === 'string' && rec.messageType.trim()) ||
    (typeof rec.status === 'string' && rec.status.trim()) ||
    id,
  );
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
