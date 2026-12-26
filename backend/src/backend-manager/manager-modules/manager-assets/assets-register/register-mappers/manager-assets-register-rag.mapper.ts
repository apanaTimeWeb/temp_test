// RESPONSIBILITY: AI/RAG structured projection mapper for manager-assets-register (Rule 117).
// FLOW: ManagerAssetsRegisterQueryController -> manager-assets-register-rag.mapper.ts -> sanitized RAG output

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerAssetsRegisterRagDocument {
  readonly id: string;
  readonly source: 'manager-assets-register';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryId', 'library_id', 'branchId', 'branch_id', 'vendorContact', 'serialNumber',
]);

/**
 * Projects a single asset record into a token-lean, PII-stripped RAG document.
 */
export function mapManagerAssetsRegisterToRag(item: unknown, index = 0): ManagerAssetsRegisterRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v);
  }
  const id = typeof rec.id === 'string' ? rec.id : `manager-assets-register-${String(index)}`;
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.assetCode === 'string' && rec.assetCode) ||
    id;
  const statusPart = typeof rec.status === 'string' ? ` (${rec.status})` : '';
  return {
    id,
    source: 'manager-assets-register',
    title,
    summary: `asset register ${title}${statusPart}`,
    metadata,
  };
}

/**
 * Projects a list, single item, or ApiSuccess envelope into RAG projection format.
 */
export function mapManagerAssetsRegisterListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerAssetsRegisterToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerAssetsRegisterToRag(item, idx))
      : mapManagerAssetsRegisterToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerAssetsRegisterToRag(payload, 0);
}
