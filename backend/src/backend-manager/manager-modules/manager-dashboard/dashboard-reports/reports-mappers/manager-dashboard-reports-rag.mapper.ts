// RESPONSIBILITY: AI/RAG structured projection mapper with recursive PII/UUID scrubbing and factual summary for manager-dashboard-reports (Rule 117).
// FLOW: QueryController -> manager-dashboard-reports-rag.mapper.ts -> envelope-preserving RAG response

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerDashboardReportsRagDocument {
  readonly id: string;
  readonly source: 'manager-dashboard-reports';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'id', 'userid', 'user_id', 'memberid', 'member_id', 'membercode', 'member_code',
  'smartid', 'smart_id', 'branch', 'branchid', 'branch_id', 'branchname', 'branch_name',
  'libraryname', 'library_name', 'tenantid', 'tenant_id', 'libraryid', 'library_id',
  'actorid', 'actor_id', 'staffid', 'staff_id',
  'email', 'phone', 'mobile', 'contact', 'phone_number', 'mobile_number',
  'studentname', 'student_name', 'membername', 'member_name', 'fullname', 'full_name',
  'managername', 'manager_name', 'dob', 'birthdate', 'birth_date', 'dateofbirth',
  'password', 'passwordhash', 'password_hash', 'token', 'accesstoken', 'refreshtoken',
  'secret', 'otp', 'aadhaar', 'pan', 'address', 'upiid', 'bankaccount',
]);

const ISO_DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}(?:[T\s]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;

function redactInlinePii(text: string): string { return redactRagInlinePii(text); }

function scrubPiiRecursive(value: unknown, parentKey?: string, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactInlinePii(value);
  if (Array.isArray(value)) {
    return value.map((item) => scrubPiiRecursive(item, parentKey, depth + 1));
  }
  if (!value || typeof value !== 'object') {
    return value;
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (PII_KEYS_LOWER.has(k.toLowerCase()) || isCanonicalRagPiiKey(k)) continue;
    if (k === 'name' && (parentKey === 'absenteeRows' || parentKey === 'absenteesChartData')) {
      continue;
    }
    clean[k] = scrubPiiRecursive(scrubRagPayload(v), k, depth + 1);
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
  const title = redactRagInlinePii((typeof rec.title === 'string' && rec.title.trim()) ||
    'Dashboard Reports Summary');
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
