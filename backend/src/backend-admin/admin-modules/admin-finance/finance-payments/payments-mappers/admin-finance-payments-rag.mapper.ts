// RESPONSIBILITY: AI/RAG structured projection mapper with PII redaction for admin-finance-payments (Rule 117).
// FLOW: AdminFinancePaymentsQueryController -> admin-finance-payments-rag.mapper.ts -> RAG output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminFinancePaymentsRagDocument {
  readonly id: string;
  readonly source: 'admin-finance-payments';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'studentname', 'student_name', 'studentemail', 'student_email', 'phone', 'studentphone', 'student_phone',
  'mobile', 'contact', 'smartid', 'smart_id', 'membercode', 'member_code', 'receivedby', 'received_by',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'memberid', 'member_id', 'planid', 'plan_id', 'transactionref', 'txnid', 'txn_id', 'utr',
  'notes', 'remark', 'remarks', 'password', 'passwordhash', 'password_hash', 'token', 'secret',
  'apikey', 'otp', 'aadhaar', 'pan', 'address', 'bankaccount', 'upiid', 'cardnumber',
]);

function deepScrubAdminPaymentsRag(value: unknown, depth = 0): unknown {
  if (depth > 6 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((entry) => deepScrubAdminPaymentsRag(entry, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = deepScrubAdminPaymentsRag(scrubRagPayload(v), depth + 1);
    }
  }
  return out;
}

export function mapAdminFinancePaymentsToRag(item: unknown, index = 0): AdminFinancePaymentsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = deepScrubAdminPaymentsRag(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `admin-finance-payments-${String(index)}`);
  const title =
    redactRagInlinePii((typeof rec.receiptNumber === 'string' && rec.receiptNumber) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id);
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
