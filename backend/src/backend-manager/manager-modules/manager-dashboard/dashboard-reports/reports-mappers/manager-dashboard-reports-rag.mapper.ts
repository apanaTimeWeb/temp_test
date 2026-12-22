// RESPONSIBILITY: AI/RAG structured projection mapper with recursive PII scrubbing for manager-dashboard-reports (Rule 117).
// FLOW: QueryController -> manager-dashboard-reports-rag.mapper.ts -> envelope-preserving RAG response

export interface ManagerDashboardReportsRagDocument {
  readonly id: string;
  readonly source: 'manager-dashboard-reports';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'phone',
  'mobile',
  'smartId',
  'studentName',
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

function scrubPiiRecursive(value: unknown, parentKey?: string): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => scrubPiiRecursive(item, parentKey));
  }
  if (!value || typeof value !== 'object') {
    return value;
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (PII_KEYS.has(k)) continue;
    // Strip student names inside absentee chart/table rows while keeping category/shift names intact.
    if (k === 'name' && (parentKey === 'absenteeRows' || parentKey === 'absenteesChartData')) {
      continue;
    }
    clean[k] = scrubPiiRecursive(v, k);
  }
  return clean;
}

export function mapManagerDashboardReportsToRag(
  item: unknown,
  index = 0,
): ManagerDashboardReportsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubPiiRecursive(rec) as Record<string, unknown>;
  const id = typeof rec.id === 'string' && rec.id.trim()
    ? rec.id
    : `manager-dashboard-reports-${String(index)}`;
  const title =
    (typeof rec.title === 'string' && rec.title.trim()) ||
    'Dashboard Reports Summary';
  return {
    id,
    source: 'manager-dashboard-reports',
    title,
    summary: `manager-dashboard-reports record ${title}`,
    metadata,
  };
}

export function mapManagerDashboardReportsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerDashboardReportsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerDashboardReportsToRag(item, idx))
      : mapManagerDashboardReportsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerDashboardReportsToRag(payload, 0);
}
