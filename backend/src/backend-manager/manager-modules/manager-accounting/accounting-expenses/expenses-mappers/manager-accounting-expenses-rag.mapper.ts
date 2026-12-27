// RESPONSIBILITY: AI/RAG structured projection mapper for manager-accounting-expenses (Rule 117).
// FLOW: ManagerAccountingExpensesQueryController -> manager-accounting-expenses-rag.mapper.ts -> sanitized RAG output

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerAccountingExpensesRagDocument {
  readonly id: string;
  readonly source: 'manager-accounting-expenses';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryId', 'library_id', 'branchId', 'branch_id', 'requestedBy', 'requested_by',
]);

/**
 * Projects a single branch expense payload into a token-lean, PII-stripped RAG document.
 */
export function mapManagerAccountingExpensesToRag(item: unknown, index = 0): ManagerAccountingExpensesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v);
  }
  const id = typeof rec.id === 'string' ? rec.id : `manager-accounting-expenses-${String(index)}`;
  const title =
    (typeof rec.categoryName === 'string' && rec.categoryName) ||
    (typeof rec.voucherNo === 'string' && rec.voucherNo) ||
    (typeof rec.name === 'string' && rec.name) ||
    id;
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
