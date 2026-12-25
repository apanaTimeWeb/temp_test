// RESPONSIBILITY: AI/RAG structured projection mapper with PII redaction for admin-finance-payments (Rule 117).
// FLOW: AdminFinancePaymentsQueryController -> admin-finance-payments-rag.mapper.ts -> RAG output

export interface AdminFinancePaymentsRagDocument {
  readonly id: string;
  readonly source: 'admin-finance-payments';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'studentName', 'studentEmail', 'phone', 'studentPhone', 'mobile', 'contact',
  'smartId', 'memberCode', 'receivedBy',
  'libraryId', 'library_id', 'branchId', 'branch_id', 'tenantId', 'tenant_id',
  'memberId', 'member_id', 'planId', 'transactionRef', 'utr', 'notes', 'remarks',
  'password', 'passwordHash', 'token', 'secret', 'apiKey', 'otp', 'aadhaar', 'pan',
  'address', 'bankAccount', 'upiId', 'cardNumber',
]);

export function mapAdminFinancePaymentsToRag(item: unknown, index = 0): AdminFinancePaymentsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' && rec.id ? rec.id : `admin-finance-payments-${String(index)}`;
  const title =
    (typeof rec.receiptNumber === 'string' && rec.receiptNumber) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-finance-payments',
    title,
    summary: `admin-finance-payments record ${title}`,
    metadata,
  };
}

export function mapAdminFinancePaymentsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminFinancePaymentsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminFinancePaymentsToRag(item, idx))
      : mapAdminFinancePaymentsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminFinancePaymentsToRag(payload, 0);
}
