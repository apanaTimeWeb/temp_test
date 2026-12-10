// RESPONSIBILITY: AI/RAG structured projection mapper for manager-finance-payment-promises (Rule 117).
// FLOW: ManagerFinancePaymentPromisesCommandController | ManagerFinancePaymentPromisesQueryController -> manager-finance-payment-promises-rag.mapper.ts -> mapped output

export interface ManagerFinancePaymentPromisesRagDocument {
  readonly id: string;
  readonly source: 'manager-finance-payment-promises';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerFinancePaymentPromisesToRag(item: unknown, index = 0): ManagerFinancePaymentPromisesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-finance-payment-promises-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-finance-payment-promises',
    title,
    summary: 'manager-finance-payment-promises record ' + title,
    metadata,
  };
}

export function mapManagerFinancePaymentPromisesListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerFinancePaymentPromisesToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerFinancePaymentPromisesToRag(item, idx))
      : mapManagerFinancePaymentPromisesToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerFinancePaymentPromisesToRag(payload, 0);
}
