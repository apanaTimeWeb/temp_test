// RESPONSIBILITY: AI/RAG structured projection mapper for manager-communication-whatsapp-templates (Rule 117).
// FLOW: ManagerCommunicationWhatsappTemplatesQueryController -> manager-communication-whatsapp-templates-rag.mapper.ts -> mapped output

export interface ManagerCommunicationWhatsappTemplatesRagDocument {
  readonly id: string;
  readonly source: 'manager-communication-whatsapp-templates';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerCommunicationWhatsappTemplatesToRag(item: unknown, index = 0): ManagerCommunicationWhatsappTemplatesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-communication-whatsapp-templates-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-communication-whatsapp-templates',
    title,
    summary: 'manager-communication-whatsapp-templates record ' + title,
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
