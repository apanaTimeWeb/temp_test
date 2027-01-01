// RESPONSIBILITY: AI/RAG structured projection mapper stripping PII for manager-communication-whatsapp-templates (Rule 117).
// FLOW: QueryController -> manager-communication-whatsapp-templates-rag.mapper.ts -> envelope-preserving RAG response

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerCommunicationWhatsappTemplatesRagDocument {
  readonly id: string;
  readonly source: 'manager-communication-whatsapp-templates';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'studentname', 'student_name', 'renderedpreview', 'rendered_preview',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name',
  'memberid', 'member_id', 'userid', 'user_id', 'password', 'passwordhash', 'password_hash',
  'token', 'secret', 'otp', 'aadhaar', 'pan',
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

export function mapManagerCommunicationWhatsappTemplatesToRag(
  item: unknown,
  index = 0,
): ManagerCommunicationWhatsappTemplatesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-communication-whatsapp-templates-${String(index)}`);
  const rawTitle = redactInlinePii(
    (typeof rec.title === 'string' && rec.title.trim()) ||
    (typeof rec.templateKey === 'string' && rec.templateKey.trim()) ||
    (typeof rec.category === 'string' && rec.category.trim()) ||
    id,
  );
  return {
    id,
    source: 'manager-communication-whatsapp-templates',
    title: rawTitle,
    summary: `manager-communication-whatsapp-templates record ${rawTitle}`,
    metadata,
  };
}

export function mapManagerCommunicationWhatsappTemplatesListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerCommunicationWhatsappTemplatesToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerCommunicationWhatsappTemplatesToRag(item, idx))
      : mapManagerCommunicationWhatsappTemplatesToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerCommunicationWhatsappTemplatesToRag(payload, 0);
}
