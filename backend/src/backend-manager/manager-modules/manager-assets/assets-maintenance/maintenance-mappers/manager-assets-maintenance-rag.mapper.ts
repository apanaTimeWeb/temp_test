// RESPONSIBILITY: AI/RAG structured projection mapper for manager-assets-maintenance (Rule 117).
// FLOW: ManagerAssetsMaintenanceQueryController -> manager-assets-maintenance-rag.mapper.ts -> sanitized RAG output

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerAssetsMaintenanceRagDocument {
  readonly id: string;
  readonly source: 'manager-assets-maintenance';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryId', 'library_id', 'branchId', 'branch_id', 'assetId', 'expenseId',
]);

/**
 * Projects a single maintenance log or asset option into a token-lean, PII-stripped RAG document.
 */
export function mapManagerAssetsMaintenanceToRag(item: unknown, index = 0): ManagerAssetsMaintenanceRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v);
  }
  const id = typeof rec.id === 'string' ? rec.id : `manager-assets-maintenance-${String(index)}`;
  const title =
    (typeof rec.assetName === 'string' && rec.assetName) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.assetCode === 'string' && rec.assetCode) ||
    id;
  const statusPart = typeof rec.status === 'string' ? ` (${rec.status})` : '';
  return {
    id,
    source: 'manager-assets-maintenance',
    title,
    summary: `asset maintenance ${title}${statusPart}`,
    metadata,
  };
}

/**
 * Projects a list, single item, or ApiSuccess envelope into RAG projection format.
 */
export function mapManagerAssetsMaintenanceListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerAssetsMaintenanceToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerAssetsMaintenanceToRag(item, idx))
      : mapManagerAssetsMaintenanceToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerAssetsMaintenanceToRag(payload, 0);
}
