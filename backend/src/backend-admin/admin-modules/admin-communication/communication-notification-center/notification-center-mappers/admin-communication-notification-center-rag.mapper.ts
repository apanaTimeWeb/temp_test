// RESPONSIBILITY: AI/RAG structured projection mapper for admin-communication-notification-center (Rule 117).
// FLOW: AdminCommunicationNotificationCenterCommandController | AdminCommunicationNotificationCenterQueryController -> admin-communication-notification-center-rag.mapper.ts -> mapped output

export interface AdminCommunicationNotificationCenterRagDocument {
  readonly id: string;
  readonly source: 'admin-communication-notification-center';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapAdminCommunicationNotificationCenterToRag(item: unknown, index = 0): AdminCommunicationNotificationCenterRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'admin-communication-notification-center-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-communication-notification-center',
    title,
    summary: 'admin-communication-notification-center record ' + title,
    metadata,
  };
}

export function mapAdminCommunicationNotificationCenterListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminCommunicationNotificationCenterToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminCommunicationNotificationCenterToRag(item, idx))
      : mapAdminCommunicationNotificationCenterToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminCommunicationNotificationCenterToRag(payload, 0);
}
