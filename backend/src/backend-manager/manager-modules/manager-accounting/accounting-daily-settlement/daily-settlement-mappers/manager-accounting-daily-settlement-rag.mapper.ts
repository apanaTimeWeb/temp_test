// RESPONSIBILITY: AI/RAG structured projection mapper for manager-accounting-daily-settlement (Rule 117).
// FLOW: ManagerAccountingDailySettlementQueryController -> manager-accounting-daily-settlement-rag.mapper.ts -> sanitized RAG output

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerAccountingDailySettlementRagDocument {
  readonly id: string;
  readonly source: 'manager-accounting-daily-settlement';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryId', 'library_id', 'managerId', 'manager_id',
]);

/**
 * Projects a single daily settlement or KPI record into a token-lean, PII-stripped RAG document.
 */
export function mapManagerAccountingDailySettlementToRag(item: unknown, index = 0): ManagerAccountingDailySettlementRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v);
  }
  const id = typeof rec.id === 'string' ? rec.id : `manager-accounting-daily-settlement-${String(index)}`;
  const title =
    (typeof rec.shiftName === 'string' && rec.shiftName) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  const datePart = typeof rec.settlementDate === 'string' ? ` on ${rec.settlementDate}` : '';
  const statusPart = typeof rec.status === 'string' ? ` (${rec.status})` : '';
  return {
    id,
    source: 'manager-accounting-daily-settlement',
    title,
    summary: `daily settlement ${title}${datePart}${statusPart}`,
    metadata,
  };
}

/**
 * Projects a list, single item, or ApiSuccess envelope into RAG projection format.
 */
export function mapManagerAccountingDailySettlementListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerAccountingDailySettlementToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerAccountingDailySettlementToRag(item, idx))
      : mapManagerAccountingDailySettlementToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerAccountingDailySettlementToRag(payload, 0);
}
