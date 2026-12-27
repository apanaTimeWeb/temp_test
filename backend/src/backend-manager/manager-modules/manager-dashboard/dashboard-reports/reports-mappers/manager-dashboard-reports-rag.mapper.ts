// RESPONSIBILITY: AI/RAG structured projection mapper with recursive PII/UUID scrubbing and factual summary for manager-dashboard-reports (Rule 117).
// FLOW: QueryController -> manager-dashboard-reports-rag.mapper.ts -> envelope-preserving RAG response

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerDashboardReportsRagDocument {
  readonly id: string;
  readonly source: 'manager-dashboard-reports';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'id',
  'userId',
  'user_id',
  'memberId',
  'member_id',
  'memberCode',
  'member_code',
  'smartId',
  'smart_id',
  'branchId',
  'branch_id',
  'tenantId',
  'tenant_id',
  'libraryId',
  'library_id',
  'email',
  'phone',
  'mobile',
  'studentName',
  'dob',
  'birthDate',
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
    if (PII_KEYS.has(k) || isCanonicalRagPiiKey(k)) continue;
    if (k === 'name' && (parentKey === 'absenteeRows' || parentKey === 'absenteesChartData')) {
      continue;
    }
    clean[k] = scrubRagPayload(scrubPiiRecursive(v, k));
  }
  return clean;
}

function buildFactualSummary(rec: Record<string, unknown>, title: string): string {
  if (Array.isArray(rec.kpiCards) && rec.kpiCards.length > 0) {
    const kpis = rec.kpiCards
      .filter((k): k is Record<string, unknown> => Boolean(k && typeof k === 'object'))
      .map((k) => `${String(k.title ?? '')}: ${String(k.value ?? '')}`)
      .filter((s) => !s.startsWith(':'));
    if (kpis.length > 0) return kpis.join(', ');
  }
  return title;
}

export function mapManagerDashboardReportsToRag(
  item: unknown,
  index = 0,
): ManagerDashboardReportsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubPiiRecursive(rec) as Record<string, unknown>;
  const id = `manager-dashboard-reports-${String(index)}`;
  const title =
    (typeof rec.title === 'string' && rec.title.trim()) ||
    'Dashboard Reports Summary';
  return {
    id,
    source: 'manager-dashboard-reports',
    title,
    summary: buildFactualSummary(rec, title),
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
