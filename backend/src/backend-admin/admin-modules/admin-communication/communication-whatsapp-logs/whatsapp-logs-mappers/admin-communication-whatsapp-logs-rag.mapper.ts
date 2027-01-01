// RESPONSIBILITY: AI/RAG structured projection mapper with strict PII & message redaction (Rule 117).
// FLOW: AdminCommunicationWhatsappLogsQueryController -> rag.mapper.ts -> RAG output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminCommunicationWhatsappLogsRagDocument {
  readonly id: string;
  readonly source: 'admin-communication-whatsapp-logs';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordhash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'recipientphone', 'recipient_phone', 'studentname', 'student_name', 'memberid', 'member_id',
  'messagecontent', 'message_content', 'message', 'errormessage', 'error_message',
  'providermessageid', 'provider_message_id', 'libraryid', 'library_id', 'branchid', 'branch_id',
  'branchname', 'branch_name', 'tenantid', 'tenant_id', 'templateid', 'template_id',
  'userid', 'user_id', 'actorid', 'actor_id', 'phone_number', 'mobile_number',
  'password_hash', 'full_name', 'actor_name',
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

export function mapAdminCommunicationWhatsappLogsToRag(item: unknown, index = 0): AdminCommunicationWhatsappLogsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `admin-communication-whatsapp-logs-${String(index)}`);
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
