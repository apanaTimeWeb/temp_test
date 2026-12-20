// RESPONSIBILITY: AI/RAG structured projection mapper with recursive PII scrubbing for manager-dashboard-overview (Rule 117).
// FLOW: QueryController -> manager-dashboard-overview-rag.mapper.ts -> envelope-preserving RAG response

export interface ManagerDashboardOverviewRagDocument {
  readonly id: string;
  readonly source: 'manager-dashboard-overview';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'phone',
  'mobile',
  'name',
  'smartId',
  'studentName',
  'parentPhone',
  'parentEmail',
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

function scrubPiiRecursive(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => scrubPiiRecursive(item));
  }
  if (!value || typeof value !== 'object') {
    return value;
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS.has(k)) {
      clean[k] = scrubPiiRecursive(v);
    }
  }
  return clean;
}

export function mapManagerDashboardOverviewToRag(
  item: unknown,
  index = 0,
): ManagerDashboardOverviewRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubPiiRecursive(rec) as Record<string, unknown>;
  const id = typeof rec.id === 'string' && rec.id.trim()
    ? rec.id
    : `manager-dashboard-overview-${String(index)}`;
  const title =
    (typeof rec.title === 'string' && rec.title.trim()) ||
    'Dashboard Overview Summary';
  return {
    id,
    source: 'manager-dashboard-overview',
    title,
    summary: `manager-dashboard-overview record ${title}`,
    metadata,
  };
}

export function mapManagerDashboardOverviewListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerDashboardOverviewToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerDashboardOverviewToRag(item, idx))
      : mapManagerDashboardOverviewToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerDashboardOverviewToRag(payload, 0);
}
