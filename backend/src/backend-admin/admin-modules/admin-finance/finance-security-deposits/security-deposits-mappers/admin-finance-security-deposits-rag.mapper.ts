// RESPONSIBILITY: AI/RAG structured projection mapper with recursive PII redaction for admin-finance-security-deposits (Rule 117).
// FLOW: AdminFinanceSecurityDepositsQueryController -> admin-finance-security-deposits-rag.mapper.ts -> PII-redacted output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminFinanceSecurityDepositsRagDocument {
  readonly id: string;
  readonly source: 'admin-finance-security-deposits';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'studentname', 'student_name', 'studentphone', 'student_phone',
  'studentemail', 'student_email', 'smartid', 'smart_id', 'collectedby', 'collected_by',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name',
  'tenantid', 'tenant_id', 'memberid', 'member_id', 'seatcode', 'seat_code',
  'deductionreason', 'deduction_reason', 'notes', 'transactionref', 'transaction_ref',
  'transactionutr', 'transaction_utr', 'utr', 'beneficiaryaccount', 'beneficiary_account',
  'password', 'passwordhash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

function deepScrubAdminDepositsRag(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(deepScrubAdminDepositsRag);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (PII_KEYS_LOWER.has(k.toLowerCase()) || isCanonicalRagPiiKey(k)) continue;
      out[k] = deepScrubAdminDepositsRag(scrubRagPayload(v));
    }
    return out;
  }
  return value;
}

export function mapAdminFinanceSecurityDepositsToRag(item: unknown, index = 0): AdminFinanceSecurityDepositsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = deepScrubAdminDepositsRag(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `admin-finance-security-deposits-${String(index)}`);
  const title =
    redactRagInlinePii((typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    id);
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
