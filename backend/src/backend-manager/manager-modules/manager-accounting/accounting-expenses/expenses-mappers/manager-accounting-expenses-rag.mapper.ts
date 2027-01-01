// RESPONSIBILITY: AI/RAG structured projection mapper for manager-accounting-expenses (Rule 117).
// FLOW: ManagerAccountingExpensesQueryController -> manager-accounting-expenses-rag.mapper.ts -> sanitized RAG output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerAccountingExpensesRagDocument {
  readonly id: string;
  readonly source: 'manager-accounting-expenses';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordhash', 'password_hash', 'token', 'accesstoken', 'refreshtoken',
  'secret', 'otp', 'aadhaar', 'pan', 'bankaccountnumber', 'ifsccode', 'ifsc', 'upiid',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'requestedby', 'requested_by', 'paidby', 'paid_by', 'paidto', 'paid_to', 'approvedby', 'approved_by',
  'vendorname', 'vendor_name', 'vendor', 'payee', 'description', 'voucherno', 'voucher_no',
  'notes', 'remarks', 'rejectionreason', 'rejection_reason', 'receipturl', 'receipt_url', 'invoiceurl', 'invoice_url',
]);

function scrubExpenseRag(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactRagInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => scrubExpenseRag(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = scrubRagPayload(scrubExpenseRag(v, depth + 1));
    }
  }
  return out;
}

/**
 * Projects a single branch expense payload into a token-lean, PII-stripped RAG document.
 */
export function mapManagerAccountingExpensesToRag(item: unknown, index = 0): ManagerAccountingExpensesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubExpenseRag(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-accounting-expenses-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.categoryName === 'string' && rec.categoryName) ||
    (typeof rec.expenseDate === 'string' && rec.expenseDate) ||
    (typeof rec.name === 'string' && rec.name) ||
    id);
  const datePart = typeof rec.expenseDate === 'string' ? ` on ${rec.expenseDate}` : '';
  const statusPart = typeof rec.status === 'string' ? ` (${rec.status})` : '';
  return {
    id,
    source: 'manager-accounting-expenses',
    title,
    summary: `branch expense ${title}${datePart}${statusPart}`,
    metadata,
  };
}

/**
 * Projects a list, single item, or ApiSuccess envelope into RAG projection format.
 */
export function mapManagerAccountingExpensesListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerAccountingExpensesToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerAccountingExpensesToRag(item, idx))
      : mapManagerAccountingExpensesToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerAccountingExpensesToRag(payload, 0);
}
