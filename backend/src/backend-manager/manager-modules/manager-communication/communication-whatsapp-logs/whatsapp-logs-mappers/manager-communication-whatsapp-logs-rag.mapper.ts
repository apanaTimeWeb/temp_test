// RESPONSIBILITY: AI/RAG structured projection mapper for manager-communication-whatsapp-logs (Rule 117).
// FLOW: ManagerCommunicationWhatsappLogsCommandController | ManagerCommunicationWhatsappLogsQueryController -> manager-communication-whatsapp-logs-rag.mapper.ts -> mapped output

export interface ManagerCommunicationWhatsappLogsRagDocument {
  readonly id: string;
  readonly source: 'manager-communication-whatsapp-logs';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerCommunicationWhatsappLogsToRag(item: unknown, index = 0): ManagerCommunicationWhatsappLogsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-communication-whatsapp-logs-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-communication-whatsapp-logs',
    title,
    summary: 'manager-communication-whatsapp-logs record ' + title,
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
