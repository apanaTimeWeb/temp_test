// RESPONSIBILITY: AI/RAG structured projection mapper with PII redaction for admin-dashboard-reports (Rule 117).
// FLOW: AdminDashboardReportsQueryController -> admin-dashboard-reports-rag.mapper.ts -> RAG output

export interface AdminDashboardReportsRagDocument {
  readonly id: string;
  readonly source: 'admin-dashboard-reports';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'contact', 'managername', 'manager_name',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'tenantid', 'tenant_id',
  'password', 'passwordhash', 'token', 'secret', 'apikey', 'otp',
  'aadhaar', 'pan', 'address', 'bankaccount', 'upiid', 'cardnumber',
]);

function redactValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactValue);
  if (!value || typeof value !== 'object') return value;
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS.has(k.toLowerCase())) cleaned[k] = redactValue(v);
  }
  return cleaned;
}

export function mapAdminDashboardReportsToRag(item: unknown, index = 0): AdminDashboardReportsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = redactValue(rec) as Record<string, unknown>;
  const id =
    (typeof rec.id === 'string' && rec.id) ||
    `admin-dashboard-reports-${String(index)}`;
  const rangeLabel = typeof rec.range === 'string' && rec.range ? `Dashboard Reports (${rec.range})` : '';
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    rangeLabel ||
    id;
  return {
    id,
    source: 'admin-dashboard-reports',
    title,
    summary: `admin-dashboard-reports record ${title}`,
    metadata,
  };
}

export function mapAdminDashboardReportsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminDashboardReportsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminDashboardReportsToRag(item, idx))
      : mapAdminDashboardReportsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminDashboardReportsToRag(payload, 0);
}
