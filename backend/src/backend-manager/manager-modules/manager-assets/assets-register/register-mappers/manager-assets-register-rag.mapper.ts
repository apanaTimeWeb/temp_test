// RESPONSIBILITY: AI/RAG structured projection mapper for manager-assets-register (Rule 117).
// FLOW: ManagerAssetsRegisterQueryController -> manager-assets-register-rag.mapper.ts -> sanitized RAG output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerAssetsRegisterRagDocument {
  readonly id: string;
  readonly source: 'manager-assets-register';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordhash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'tenantid', 'tenant_id',
  'branchname', 'branch_name',
  'vendorname', 'vendor_name', 'vendorcontact', 'vendor_contact',
  'amcvendorname', 'amc_vendor_name', 'amcvendorcontact', 'amc_vendor_contact',
  'locationwithinbranch', 'location_within_branch',
  'serialnumber', 'serial_number', 'invoiceurl', 'invoice_url', 'notes', 'remarks',
]);

/**
 * Projects a single asset record into a token-lean, PII-stripped RAG document.
 */
export function mapManagerAssetsRegisterToRag(item: unknown, index = 0): ManagerAssetsRegisterRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const lowerKeys = new Set(Array.from(PII_KEYS_LOWER, (x) => x.toLowerCase()));
  const metadata = scrubRagPayload(rec, 5, lowerKeys) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-assets-register-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.assetCode === 'string' && rec.assetCode) ||
    id);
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
