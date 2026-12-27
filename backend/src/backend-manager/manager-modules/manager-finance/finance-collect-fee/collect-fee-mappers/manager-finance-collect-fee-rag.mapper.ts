// RESPONSIBILITY: AI/RAG structured projection mapper stripping PII for manager-finance-collect-fee (Rule 117).
// FLOW: QueryController -> manager-finance-collect-fee-rag.mapper.ts -> envelope-preserving RAG response

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerFinanceCollectFeeRagDocument {
  readonly id: string;
  readonly source: 'manager-finance-collect-fee';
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

export function mapManagerFinanceCollectFeeToRag(
  item: unknown,
  index = 0,
): ManagerFinanceCollectFeeRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v);
  }
  const id = typeof rec.id === 'string' && rec.id.trim()
    ? rec.id
    : `manager-finance-collect-fee-${String(index)}`;
  const rawTitle =
    (typeof rec.planName === 'string' && rec.planName.trim()) ||
    (typeof rec.feeStatus === 'string' && rec.feeStatus.trim()) ||
    id;
  return {
    id,
    source: 'manager-finance-collect-fee',
    title: rawTitle,
    summary: `manager-finance-collect-fee record ${rawTitle}`,
    metadata,
  };
}

export function mapManagerFinanceCollectFeeListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerFinanceCollectFeeToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerFinanceCollectFeeToRag(item, idx))
      : mapManagerFinanceCollectFeeToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerFinanceCollectFeeToRag(payload, 0);
}
