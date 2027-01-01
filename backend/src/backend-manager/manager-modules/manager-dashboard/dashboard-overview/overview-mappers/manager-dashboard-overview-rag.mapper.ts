// RESPONSIBILITY: AI/RAG structured projection mapper with recursive PII/UUID scrubbing and factual summary for manager-dashboard-overview (Rule 117).
// FLOW: QueryController -> manager-dashboard-overview-rag.mapper.ts -> envelope-preserving RAG response

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerDashboardOverviewRagDocument {
  readonly id: string;
  readonly source: 'manager-dashboard-overview';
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
  'name', 'fullname', 'full_name', 'studentname', 'student_name',
  'membername', 'member_name', 'managername', 'manager_name',
  'parentphone', 'parent_phone', 'parentemail', 'parent_email',
  'dob', 'birthdate', 'birth_date', 'dateofbirth',
  'password', 'passwordhash', 'password_hash', 'token', 'accesstoken', 'refreshtoken',
  'secret', 'otp', 'aadhaar', 'pan', 'address', 'upiid', 'bankaccount',
]);

const ISO_DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}(?:[T\s]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;

function redactInlinePii(text: string): string { return redactRagInlinePii(text); }

function scrubPiiRecursive(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactInlinePii(value);
  if (Array.isArray(value)) {
    return value.map((item) => scrubPiiRecursive(item, depth + 1));
  }
  if (!value || typeof value !== 'object') {
    return value;
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      clean[k] = scrubPiiRecursive(scrubRagPayload(v), depth + 1);
    }
  }
  return clean;
}

function buildFactualSummary(rec: Record<string, unknown>, title: string): string {
  const parts: string[] = [];
  if (Array.isArray(rec.kpiData) && rec.kpiData.length > 0) {
    const kpis = rec.kpiData
      .filter((k): k is Record<string, unknown> => Boolean(k && typeof k === 'object'))
      .map((k) => `${String(k.title ?? '')}: ${String(k.value ?? '')}`)
      .filter((s) => !s.startsWith(':'));
    if (kpis.length > 0) parts.push(kpis.join(', '));
  }
  if (Array.isArray(rec.seatData) && rec.seatData.length > 0) {
    parts.push(`Seats tracked: ${String(rec.seatData.length)}`);
  }
  if (rec.operationalAlerts && typeof rec.operationalAlerts === 'object') {
    const alerts = rec.operationalAlerts as Record<string, unknown>;
    parts.push(
      `Dropout risk: ${String(alerts.dropoutRiskCount ?? 0)}, Facility tickets: ${String(alerts.facilityTicketsCount ?? 0)}, Open enquiries: ${String(alerts.hotLeadsCount ?? 0)}`,
    );
  }
  if (parts.length > 0) {
    return parts.join(' | ');
  }
  return title;
}

export function mapManagerDashboardOverviewToRag(
  item: unknown,
  index = 0,
): ManagerDashboardOverviewRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubPiiRecursive(rec) as Record<string, unknown>;
  const id = `manager-dashboard-overview-${String(index)}`;
  const title = redactRagInlinePii((typeof rec.title === 'string' && rec.title.trim()) ||
    'Dashboard Overview Summary');
  return {
    id,
    source: 'manager-dashboard-overview',
    title,
    summary: buildFactualSummary(rec, title),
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
