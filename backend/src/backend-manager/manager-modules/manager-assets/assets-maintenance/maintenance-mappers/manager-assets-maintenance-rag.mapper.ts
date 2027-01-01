// RESPONSIBILITY: AI/RAG structured projection mapper for manager-assets-maintenance (Rule 117).
// FLOW: ManagerAssetsMaintenanceQueryController -> manager-assets-maintenance-rag.mapper.ts -> sanitized RAG output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerAssetsMaintenanceRagDocument {
  readonly id: string;
  readonly source: 'manager-assets-maintenance';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordhash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'tenantid', 'tenant_id',
  'branchname', 'branch_name', 'assetid', 'asset_id', 'expenseid', 'expense_id',
  'vendorname', 'vendor_name', 'vendorcontact', 'vendor_contact',
  'technicianname', 'technician_name', 'technicianphone', 'technician_phone',
  'reportedby', 'reported_by', 'issue', 'notes', 'remarks', 'resolutionnotes', 'resolution_notes',
]);

/**
 * Projects a single maintenance log or asset option into a token-lean, PII-stripped RAG document.
 */
export function mapManagerAssetsMaintenanceToRag(item: unknown, index = 0): ManagerAssetsMaintenanceRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const lowerKeys = new Set(Array.from(PII_KEYS_LOWER, (x) => x.toLowerCase()));
  const metadata = scrubRagPayload(rec, 5, lowerKeys) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-assets-maintenance-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.assetName === 'string' && rec.assetName) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.assetCode === 'string' && rec.assetCode) ||
    id);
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
