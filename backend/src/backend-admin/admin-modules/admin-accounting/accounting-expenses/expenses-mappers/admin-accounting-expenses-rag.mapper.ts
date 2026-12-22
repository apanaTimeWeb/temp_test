// RESPONSIBILITY: AI/RAG structured projection mapper for admin-accounting-expenses (Rule 117).
// FLOW: AdminAccountingExpensesQueryController -> admin-accounting-expenses-rag.mapper.ts -> sanitized output

export interface AdminAccountingExpensesRagDocument {
  readonly id: string;
  readonly source: 'admin-accounting-expenses';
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

/** Projects a single expense or category record into a sanitized RAG document excluding PII and secrets. */
export function mapAdminAccountingExpensesToRag(item: unknown, index = 0): AdminAccountingExpensesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'admin-accounting-expenses-' + String(index);
  const title =
    (typeof rec.voucherNo === 'string' && rec.voucherNo) ||
    (typeof rec.description === 'string' && rec.description) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    id;
  return {
    id,
    source: 'admin-accounting-expenses',
    title,
    summary: 'admin-accounting-expenses record ' + title,
    metadata,
  };
}

/** Projects a list, single item, or envelope payload into RAG format while stripping sensitive fields. */
export function mapAdminAccountingExpensesListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminAccountingExpensesToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminAccountingExpensesToRag(item, idx))
      : mapAdminAccountingExpensesToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminAccountingExpensesToRag(payload, 0);
}
