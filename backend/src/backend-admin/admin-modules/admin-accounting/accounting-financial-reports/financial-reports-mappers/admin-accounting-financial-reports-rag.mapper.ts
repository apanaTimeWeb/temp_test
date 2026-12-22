// RESPONSIBILITY: AI/RAG structured projection mapper for admin-accounting-financial-reports (Rule 117).
// FLOW: AdminAccountingFinancialReportsQueryController -> admin-accounting-financial-reports-rag.mapper.ts -> sanitized output

export interface AdminAccountingFinancialReportsRagDocument {
  readonly id: string;
  readonly source: 'admin-accounting-financial-reports';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'accessToken',
  'refreshToken', 'secret', 'otp', 'aadhaar', 'pan', 'bankAccountNumber', 'ifscCode',
]);

/** Projects a single financial report record into a sanitized RAG document excluding PII and secrets. */
export function mapAdminAccountingFinancialReportsToRag(item: unknown, index = 0): AdminAccountingFinancialReportsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'admin-accounting-financial-reports-' + String(index);
  const start = typeof rec.startDate === 'string' && rec.startDate ? rec.startDate : 'ALL';
  const end = typeof rec.endDate === 'string' && rec.endDate ? rec.endDate : 'ALL';
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.totalIncomeMinor === 'string' && `Financial Report ${start}..${end}`) ||
    id;
  return { id, source: 'admin-accounting-financial-reports', title, summary: 'admin-accounting-financial-reports record ' + title, metadata };
}

/** Projects a list, single item, or envelope payload into RAG format while stripping sensitive fields. */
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
