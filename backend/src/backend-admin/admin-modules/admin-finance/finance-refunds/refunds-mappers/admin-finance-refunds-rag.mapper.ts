// RESPONSIBILITY: AI/RAG structured projection mapper with recursive PII redaction for admin-finance-refunds (Rule 117).
// FLOW: AdminFinanceRefundsQueryController -> admin-finance-refunds-rag.mapper.ts -> PII-redacted output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminFinanceRefundsRagDocument {
  readonly id: string;
  readonly source: 'admin-finance-refunds';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'studentname', 'student_name', 'studentemail', 'student_email', 'phone', 'studentphone', 'student_phone',
  'mobile', 'smartid', 'smart_id', 'processedby', 'processed_by',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'memberid', 'member_id', 'paymentid', 'payment_id', 'securitydepositid', 'security_deposit_id',
  'reason', 'rejectionreason', 'rejection_reason', 'notes', 'transactionref', 'transaction_ref', 'utr',
  'transactionutr', 'transaction_utr', 'beneficiaryaccount', 'beneficiary_account',
  'receiptnumber', 'receipt_number', 'beneficiaryname', 'beneficiary_name', 'receipturl', 'receipt_url',
  'password', 'passwordhash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

function deepScrubRefundsRag(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(deepScrubRefundsRag);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (PII_KEYS_LOWER.has(k.toLowerCase()) || isCanonicalRagPiiKey(k)) continue;
      out[k] = deepScrubRefundsRag(scrubRagPayload(v));
    }
    return out;
  }
  return value;
}

export function mapAdminFinanceRefundsToRag(item: unknown, index = 0): AdminFinanceRefundsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = deepScrubRefundsRag(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `admin-finance-refunds-${String(index)}`);
  const title =
    redactRagInlinePii((typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    id);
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
