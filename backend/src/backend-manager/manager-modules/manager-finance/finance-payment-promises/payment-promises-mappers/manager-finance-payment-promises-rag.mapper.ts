// RESPONSIBILITY: AI/RAG structured projection mapper stripping PII and preserving envelope (Rule 117).
// FLOW: QueryController -> manager-finance-payment-promises-rag.mapper.ts -> RAG response envelope

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerFinancePaymentPromisesRagDocument {
  readonly id: string;
  readonly source: 'manager-finance-payment-promises';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'phone',
  'mobile',
  'name',
  'studentName',
  'smartId',
  'libraryId',
  'library_id',
  'password',
  'passwordHash',
  'token',
  'secret',
  'otp',
  'aadhaar',
  'pan',
  'address',
]);

export function mapManagerFinancePaymentPromisesToRag(
  item: unknown,
  index = 0,
): ManagerFinancePaymentPromisesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v);
  }
  const id = typeof rec.id === 'string' && rec.id.trim()
    ? rec.id
    : `manager-finance-payment-promises-${String(index)}`;
  const title =
    (typeof rec.status === 'string' && rec.status.trim()) ||
    (typeof rec.expectedDate === 'string' && rec.expectedDate.trim()) ||
    id;
  return {
    id,
    source: 'manager-finance-payment-promises',
    title,
    summary: `manager-finance-payment-promises record ${title}`,
    metadata,
  };
}

export function mapManagerFinancePaymentPromisesListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerFinancePaymentPromisesToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerFinancePaymentPromisesToRag(item, idx))
      : mapManagerFinancePaymentPromisesToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerFinancePaymentPromisesToRag(payload, 0);
}
