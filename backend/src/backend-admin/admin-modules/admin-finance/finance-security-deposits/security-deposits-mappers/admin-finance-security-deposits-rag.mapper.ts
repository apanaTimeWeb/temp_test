// RESPONSIBILITY: AI/RAG structured projection mapper for admin-finance-security-deposits (Rule 117).
// FLOW: AdminFinanceSecurityDepositsQueryController -> admin-finance-security-deposits-rag.mapper.ts -> PII-redacted output

export interface AdminFinanceSecurityDepositsRagDocument {
  readonly id: string;
  readonly source: 'admin-finance-security-deposits';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'studentName', 'studentPhone', 'studentEmail', 'smartId', 'collectedBy',
  'libraryId', 'library_id', 'branchId', 'branch_id', 'branchName', 'branch_name',
  'tenantId', 'tenant_id', 'memberId', 'member_id', 'seatCode', 'seat_code',
  'deductionReason', 'deduction_reason', 'notes', 'transactionRef', 'transaction_ref', 'utr',
  'beneficiaryAccount', 'beneficiary_account',
  'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapAdminFinanceSecurityDepositsToRag(item: unknown, index = 0): AdminFinanceSecurityDepositsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : `admin-finance-security-deposits-${String(index)}`;
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    id;
  return {
    id,
    source: 'admin-finance-security-deposits',
    title,
    summary: `admin-finance-security-deposits record ${title}`,
    metadata,
  };
}

export function mapAdminFinanceSecurityDepositsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminFinanceSecurityDepositsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminFinanceSecurityDepositsToRag(item, idx))
      : mapAdminFinanceSecurityDepositsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminFinanceSecurityDepositsToRag(payload, 0);
}
