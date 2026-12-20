// RESPONSIBILITY: AI/RAG structured projection mapper with PII redaction for admin-communication-whatsapp-templates (Rule 117).
// FLOW: AdminCommunicationWhatsappTemplatesQueryController -> admin-communication-whatsapp-templates-rag.mapper.ts -> RAG output

export interface AdminCommunicationWhatsappTemplatesRagDocument {
  readonly id: string;
  readonly source: 'admin-communication-whatsapp-templates';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'phone',
  'mobile',
  'recipientPhone',
  'contact',
  'password',
  'passwordHash',
  'token',
  'secret',
  'apiKey',
  'otp',
  'aadhaar',
  'pan',
  'address',
  'bankAccount',
  'upiId',
  'cardNumber',
]);

export function mapAdminCommunicationWhatsappTemplatesToRag(
  item: unknown,
  index = 0,
): AdminCommunicationWhatsappTemplatesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' && rec.id ? rec.id : `admin-communication-whatsapp-templates-${String(index)}`;
  const title =
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.templateKey === 'string' && rec.templateKey) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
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
