// RESPONSIBILITY: AI/RAG structured projection mapper for manager-accounting-daily-settlement (Rule 117).
// FLOW: ManagerAccountingDailySettlementCommandController | ManagerAccountingDailySettlementQueryController -> manager-accounting-daily-settlement-rag.mapper.ts -> mapped output

export interface ManagerAccountingDailySettlementRagDocument {
  readonly id: string;
  readonly source: 'manager-accounting-daily-settlement';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerAccountingDailySettlementToRag(item: unknown, index = 0): ManagerAccountingDailySettlementRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-accounting-daily-settlement-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-accounting-daily-settlement',
    title,
    summary: 'manager-accounting-daily-settlement record ' + title,
    metadata,
  };
}

export function mapManagerAccountingDailySettlementListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerAccountingDailySettlementToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerAccountingDailySettlementToRag(item, idx))
      : mapManagerAccountingDailySettlementToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerAccountingDailySettlementToRag(payload, 0);
}
