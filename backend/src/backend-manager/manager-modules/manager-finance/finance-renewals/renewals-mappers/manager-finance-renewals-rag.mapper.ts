// RESPONSIBILITY: AI/RAG structured projection mapper for manager-finance-renewals (Rule 117).
// FLOW: ManagerFinanceRenewalsCommandController | ManagerFinanceRenewalsQueryController -> manager-finance-renewals-rag.mapper.ts -> mapped output

export interface ManagerFinanceRenewalsRagDocument {
  readonly id: string;
  readonly source: 'manager-finance-renewals';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerFinanceRenewalsToRag(item: unknown, index = 0): ManagerFinanceRenewalsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-finance-renewals-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-finance-renewals',
    title,
    summary: 'manager-finance-renewals record ' + title,
    metadata,
  };
}

export function mapManagerFinanceRenewalsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerFinanceRenewalsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerFinanceRenewalsToRag(item, idx))
      : mapManagerFinanceRenewalsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerFinanceRenewalsToRag(payload, 0);
}
