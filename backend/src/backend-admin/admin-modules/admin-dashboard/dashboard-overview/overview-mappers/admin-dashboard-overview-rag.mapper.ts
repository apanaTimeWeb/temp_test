// RESPONSIBILITY: AI/RAG structured projection mapper with recursive PII/ID scrubbing for admin-dashboard-overview (Rule 117).
// FLOW: AdminDashboardOverviewQueryController -> admin-dashboard-overview-rag.mapper.ts -> RAG output

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminDashboardOverviewRagDocument {
  readonly id: string;
  readonly source: 'admin-dashboard-overview';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'contact', 'phone_number', 'mobile_number',
  'name', 'fullname', 'full_name', 'studentname', 'student_name',
  'membername', 'member_name', 'managername', 'manager_name',
  'actorname', 'actor_name', 'ownername', 'owner_name',
  'branch', 'branchname', 'branch_name', 'libraryname', 'library_name',
  'password', 'passwordhash', 'password_hash', 'token', 'accesstoken', 'refreshtoken',
  'secret', 'apikey', 'otp', 'aadhaar', 'pan', 'address', 'dob', 'birthdate', 'birth_date',
  'bankaccount', 'bankaccountnumber', 'ifsccode', 'upiid', 'cardnumber',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'tenantid', 'tenant_id',
  'userid', 'user_id', 'actorid', 'actor_id', 'memberid', 'member_id',
  'staffid', 'staff_id', 'smartid', 'smart_id', 'membercode', 'member_code',
]);

const ISO_DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}(?:[T\s]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;

function redactInlinePii(text: string): string {
  if (ISO_DATE_ONLY_RE.test(text.trim())) return text;
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]')
    .replace(/(?<!\d)(?:\+?\d[\d\s()]{7,}\d|\+\d{1,3}[-\s]?\d{3,5}[-\s]?\d{4,6}|\d{3}-\d{3}-\d{4})(?!\d)/g, '[REDACTED_PHONE]');
}

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => scrubRagValue(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = scrubRagValue(scrubRagPayload(v), depth + 1);
    }
  }
  return out;
}

export function mapAdminDashboardOverviewToRag(item: unknown, index = 0): AdminDashboardOverviewRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = `admin-dashboard-overview-${String(index)}`;
  const rawTitle =
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    (typeof rec.range === 'string' && rec.range ? `Dashboard Overview (${rec.range})` : '') ||
    id;
  const title = redactInlinePii(rawTitle);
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
