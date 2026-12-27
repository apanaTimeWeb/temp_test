// RESPONSIBILITY: AI/RAG structured projection mapper stripping PII for manager-communication-whatsapp-templates (Rule 117).
// FLOW: QueryController -> manager-communication-whatsapp-templates-rag.mapper.ts -> envelope-preserving RAG response

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerCommunicationWhatsappTemplatesRagDocument {
  readonly id: string;
  readonly source: 'manager-communication-whatsapp-templates';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'phone',
  'mobile',
  'studentName',
  'student_name',
  'renderedPreview',
  'libraryId',
  'library_id',
  'branchId',
  'branch_id',
  'memberId',
  'member_id',
  'userId',
  'user_id',
  'password',
  'passwordHash',
  'token',
  'secret',
  'otp',
  'aadhaar',
  'pan',
]);

export function mapManagerCommunicationWhatsappTemplatesToRag(
  item: unknown,
  index = 0,
): ManagerCommunicationWhatsappTemplatesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v);
  }
  const id = typeof rec.id === 'string' && rec.id.trim()
    ? rec.id
    : `manager-communication-whatsapp-templates-${String(index)}`;
  const rawTitle =
    (typeof rec.title === 'string' && rec.title.trim()) ||
    (typeof rec.templateKey === 'string' && rec.templateKey.trim()) ||
    (typeof rec.category === 'string' && rec.category.trim()) ||
    id;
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
