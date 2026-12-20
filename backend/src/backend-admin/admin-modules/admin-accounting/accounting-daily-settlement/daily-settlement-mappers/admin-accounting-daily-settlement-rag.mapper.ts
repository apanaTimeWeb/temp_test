// RESPONSIBILITY: AI/RAG structured projection mapper for admin-accounting-daily-settlement (Rule 117).
// FLOW: AdminAccountingDailySettlementQueryController -> admin-accounting-daily-settlement-rag.mapper.ts -> sanitized output

export interface AdminAccountingDailySettlementRagDocument {
  readonly id: string;
  readonly source: 'admin-accounting-daily-settlement';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'phone',
  'mobile',
  'password',
  'passwordHash',
  'token',
  'accessToken',
  'refreshToken',
  'secret',
  'otp',
  'aadhaar',
  'pan',
  'bankAccountNumber',
  'ifscCode',
]);

/**
 * Projects a single settlement/KPI object into a sanitized RAG document excluding PII and secrets.
 */
export function mapAdminAccountingDailySettlementToRag(item: unknown, index = 0): AdminAccountingDailySettlementRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'admin-accounting-daily-settlement-' + String(index);
  const title =
    (typeof rec.shiftName === 'string' && typeof rec.settlementDate === 'string' && `${rec.settlementDate} ${rec.shiftName}`) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-accounting-daily-settlement',
    title,
    summary: 'admin-accounting-daily-settlement record ' + title,
    metadata,
  };
}

/**
 * Projects a list, single item, or envelope payload into RAG format while stripping sensitive fields.
 */
export function mapAdminAccountingDailySettlementListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminAccountingDailySettlementToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminAccountingDailySettlementToRag(item, idx))
      : mapAdminAccountingDailySettlementToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminAccountingDailySettlementToRag(payload, 0);
}
