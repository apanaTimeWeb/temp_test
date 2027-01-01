// RESPONSIBILITY: AI/RAG structured projection mapper with PII redaction for admin-communication-whatsapp-templates (Rule 117).
// FLOW: AdminCommunicationWhatsappTemplatesQueryController -> admin-communication-whatsapp-templates-rag.mapper.ts -> RAG output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminCommunicationWhatsappTemplatesRagDocument {
  readonly id: string;
  readonly source: 'admin-communication-whatsapp-templates';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'recipientphone', 'recipient_phone', 'contact',
  'password', 'passwordhash', 'token', 'secret', 'apikey', 'api_key', 'otp', 'aadhaar', 'pan',
  'address', 'bankaccount', 'upiid', 'cardnumber',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'tenantid', 'tenant_id',
  'createdby', 'created_by', 'updatedby', 'updated_by', 'userid', 'user_id',
  'phone_number', 'mobile_number', 'password_hash', 'full_name', 'actor_name', 'actorid', 'actor_id', 'memberid', 'member_id',
]);

const redactInlinePii = (text: string): string =>
  text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]').replace(/(?:\+?\d[\d\s\-()]{7,}\d)/g, '[REDACTED_PHONE]');

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactRagInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => scrubRagValue(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = scrubRagValue(scrubRagPayload(v, 5, PII_KEYS_LOWER), depth + 1);
    }
  }
  return out;
}

export function mapAdminCommunicationWhatsappTemplatesToRag(
  item: unknown,
  index = 0,
): AdminCommunicationWhatsappTemplatesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `admin-communication-whatsapp-templates-${String(index)}`);
  const rawTitle =
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.templateKey === 'string' && rec.templateKey) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  const title =
    redactRagInlinePii(redactInlinePii(rawTitle));
  return {
    id,
    source: 'admin-communication-whatsapp-templates',
    title,
    summary: `admin-communication-whatsapp-templates record ${title}`,
    metadata,
  };
}

export function mapAdminCommunicationWhatsappTemplatesListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminCommunicationWhatsappTemplatesToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminCommunicationWhatsappTemplatesToRag(item, idx))
      : mapAdminCommunicationWhatsappTemplatesToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminCommunicationWhatsappTemplatesToRag(payload, 0);
}
