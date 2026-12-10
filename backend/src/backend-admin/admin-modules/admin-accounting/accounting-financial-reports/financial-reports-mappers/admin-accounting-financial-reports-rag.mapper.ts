// RESPONSIBILITY: AI/RAG structured projection mapper for admin-accounting-financial-reports (Rule 117).
// FLOW: AdminAccountingFinancialReportsQueryController -> admin-accounting-financial-reports-rag.mapper.ts -> mapped output

export interface AdminAccountingFinancialReportsRagDocument {
  readonly id: string;
  readonly source: 'admin-accounting-financial-reports';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapAdminAccountingFinancialReportsToRag(item: unknown, index = 0): AdminAccountingFinancialReportsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'admin-accounting-financial-reports-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-accounting-financial-reports',
    title,
    summary: 'admin-accounting-financial-reports record ' + title,
    metadata,
  };
}

export function mapAdminAccountingFinancialReportsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminAccountingFinancialReportsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminAccountingFinancialReportsToRag(item, idx))
      : mapAdminAccountingFinancialReportsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminAccountingFinancialReportsToRag(payload, 0);
}
