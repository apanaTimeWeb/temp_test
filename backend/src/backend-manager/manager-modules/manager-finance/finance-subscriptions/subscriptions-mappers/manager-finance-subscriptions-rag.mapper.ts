// RESPONSIBILITY: AI/RAG structured projection mapper for manager-finance-subscriptions (Rule 117).
// FLOW: ManagerFinanceSubscriptionsCommandController | ManagerFinanceSubscriptionsQueryController -> manager-finance-subscriptions-rag.mapper.ts -> mapped output

export interface ManagerFinanceSubscriptionsRagDocument {
  readonly id: string;
  readonly source: 'manager-finance-subscriptions';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerFinanceSubscriptionsToRag(item: unknown, index = 0): ManagerFinanceSubscriptionsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-finance-subscriptions-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-finance-subscriptions',
    title,
    summary: 'manager-finance-subscriptions record ' + title,
    metadata,
  };
}

export function mapManagerFinanceSubscriptionsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerFinanceSubscriptionsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerFinanceSubscriptionsToRag(item, idx))
      : mapManagerFinanceSubscriptionsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerFinanceSubscriptionsToRag(payload, 0);
}
