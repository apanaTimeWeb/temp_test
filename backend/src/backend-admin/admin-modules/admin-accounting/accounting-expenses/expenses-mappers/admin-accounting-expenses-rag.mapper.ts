// RESPONSIBILITY: AI/RAG structured projection mapper for admin-accounting-expenses (Rule 117).
// FLOW: AdminAccountingExpensesQueryController -> admin-accounting-expenses-rag.mapper.ts -> sanitized output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminAccountingExpensesRagDocument {
  readonly id: string;
  readonly source: 'admin-accounting-expenses';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordhash', 'password_hash', 'token', 'accesstoken', 'refreshtoken',
  'secret', 'otp', 'aadhaar', 'pan', 'bankaccountnumber', 'ifsccode', 'ifsc', 'upiid',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'staffid', 'staff_id', 'userid', 'user_id', 'actorid', 'actor_id', 'memberid', 'member_id',
  'requestedby', 'requested_by', 'paidby', 'paid_by', 'paidto', 'paid_to', 'approvedby', 'approved_by', 'rejectedby', 'rejected_by',
  'createdby', 'created_by', 'vendorname', 'vendor_name', 'vendor', 'payee',
  'description', 'voucherno', 'voucher_no', 'notes', 'remarks', 'rejectionreason', 'rejection_reason', 'receipturl', 'receipt_url', 'invoiceurl', 'invoice_url',
  'phone_number', 'mobile_number', 'full_name', 'actor_name',
]);

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactRagInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => scrubRagValue(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = scrubRagValue(scrubRagPayload(v, 5, PII_KEYS_LOWER), depth + 1);
    }
  }
  return out;
}

/** Projects a single expense or category record into a sanitized RAG document excluding PII and secrets. */
export function mapAdminAccountingExpensesToRag(item: unknown, index = 0): AdminAccountingExpensesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, 'admin-accounting-expenses-' + String(index));
  const title =
    redactRagInlinePii((typeof rec.categoryName === 'string' && rec.categoryName) ||
    (typeof rec.category === 'string' && rec.category) ||
    (typeof rec.expenseDate === 'string' && rec.expenseDate) ||
    (typeof rec.name === 'string' && rec.name) ||
    id);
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
