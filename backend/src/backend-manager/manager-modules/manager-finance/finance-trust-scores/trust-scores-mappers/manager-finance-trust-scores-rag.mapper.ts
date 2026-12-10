// RESPONSIBILITY: AI/RAG structured projection mapper for manager-finance-trust-scores (Rule 117).
// FLOW: ManagerFinanceTrustScoresQueryController -> manager-finance-trust-scores-rag.mapper.ts -> mapped output

export interface ManagerFinanceTrustScoresRagDocument {
  readonly id: string;
  readonly source: 'manager-finance-trust-scores';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerFinanceTrustScoresToRag(item: unknown, index = 0): ManagerFinanceTrustScoresRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-finance-trust-scores-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-finance-trust-scores',
    title,
    summary: 'manager-finance-trust-scores record ' + title,
    metadata,
  };
}

export function mapManagerFinanceTrustScoresListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerFinanceTrustScoresToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerFinanceTrustScoresToRag(item, idx))
      : mapManagerFinanceTrustScoresToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerFinanceTrustScoresToRag(payload, 0);
}
