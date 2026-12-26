// RESPONSIBILITY: AI/RAG structured projection mapper for admin-finance-refunds (Rule 117).
// FLOW: AdminFinanceRefundsQueryController -> admin-finance-refunds-rag.mapper.ts -> PII-redacted output

export interface AdminFinanceRefundsRagDocument {
  readonly id: string;
  readonly source: 'admin-finance-refunds';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'studentName', 'studentEmail', 'phone', 'studentPhone', 'mobile', 'smartId', 'processedBy',
  'libraryId', 'library_id', 'branchId', 'branch_id', 'tenantId', 'tenant_id',
  'memberId', 'member_id', 'paymentId', 'payment_id', 'securityDepositId', 'security_deposit_id',
  'reason', 'rejectionReason', 'rejection_reason', 'notes', 'transactionRef', 'utr',
  'transactionUtr', 'transaction_utr', 'beneficiaryAccount', 'beneficiary_account',
  'receiptNumber', 'receipt_number',
  'beneficiaryName', 'receiptUrl',
  'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapAdminFinanceRefundsToRag(item: unknown, index = 0): AdminFinanceRefundsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : `admin-finance-refunds-${String(index)}`;
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    id;
  return {
    id,
    source: 'admin-finance-refunds',
    title,
    summary: `admin-finance-refunds record ${title}`,
    metadata,
  };
}

export function mapAdminFinanceRefundsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminFinanceRefundsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminFinanceRefundsToRag(item, idx))
      : mapAdminFinanceRefundsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminFinanceRefundsToRag(payload, 0);
}
