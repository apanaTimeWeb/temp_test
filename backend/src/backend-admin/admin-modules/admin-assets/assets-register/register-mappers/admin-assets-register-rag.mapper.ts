// RESPONSIBILITY: AI/RAG structured projection mapper with strict PII redaction for admin-assets-register (Rule 117).
// FLOW: AdminAssetsRegisterQueryController -> admin-assets-register-rag.mapper.ts -> RAG output

export interface AdminAssetsRegisterRagDocument {
  readonly id: string;
  readonly source: 'admin-assets-register';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'vendorContact', 'amcVendorContact', 'serialNumber',
  'vendor_contact', 'amc_vendor_contact', 'serial_number',
  'libraryId', 'library_id', 'branchId', 'branch_id', 'tenantId', 'tenant_id',
  'assignedStaffId', 'assignedMemberId', 'invoiceUrl', 'notes', 'remarks',
]);

export function mapAdminAssetsRegisterToRag(item: unknown, index = 0): AdminAssetsRegisterRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : `admin-assets-register-${String(index)}`;
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.assetCode === 'string' && rec.assetCode) ||
    (typeof rec.title === 'string' && rec.title) ||
    id;
  return {
    id,
    source: 'admin-assets-register',
    title,
    summary: `admin-assets-register record ${title}`,
    metadata,
  };
}

export function mapAdminAssetsRegisterListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminAssetsRegisterToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminAssetsRegisterToRag(item, idx))
      : mapAdminAssetsRegisterToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminAssetsRegisterToRag(payload, 0);
}
