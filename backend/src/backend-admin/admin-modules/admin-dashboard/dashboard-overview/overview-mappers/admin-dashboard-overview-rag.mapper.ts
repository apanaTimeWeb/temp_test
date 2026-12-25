// RESPONSIBILITY: AI/RAG structured projection mapper with PII redaction for admin-dashboard-overview (Rule 117).
// FLOW: AdminDashboardOverviewQueryController -> admin-dashboard-overview-rag.mapper.ts -> RAG output

export interface AdminDashboardOverviewRagDocument {
  readonly id: string;
  readonly source: 'admin-dashboard-overview';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'phone',
  'mobile',
  'contact',
  'managerName',
  'manager_name',
  'password',
  'passwordHash',
  'token',
  'secret',
  'apiKey',
  'otp',
  'aadhaar',
  'pan',
  'address',
  'bankAccount',
  'upiId',
  'libraryId',
  'library_id',
  'branchId',
  'branch_id',
  'tenantId',
  'tenant_id',
  'cardNumber',
]);

export function mapAdminDashboardOverviewToRag(item: unknown, index = 0): AdminDashboardOverviewRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id =
    (typeof rec.id === 'string' && rec.id) ||
    (typeof rec.branchId === 'string' && rec.branchId) ||
    (typeof rec.libraryId === 'string' && rec.libraryId) ||
    `admin-dashboard-overview-${String(index)}`;
  const title =
    (typeof rec.branchName === 'string' && rec.branchName) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-dashboard-overview',
    title,
    summary: `admin-dashboard-overview record ${title}`,
    metadata,
  };
}

export function mapAdminDashboardOverviewListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminDashboardOverviewToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminDashboardOverviewToRag(item, idx))
      : mapAdminDashboardOverviewToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminDashboardOverviewToRag(payload, 0);
}
