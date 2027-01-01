// RESPONSIBILITY: AI/RAG structured projection mapper for admin-accounting-financial-reports (Rule 117).
// FLOW: AdminAccountingFinancialReportsQueryController -> admin-accounting-financial-reports-rag.mapper.ts -> sanitized output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminAccountingFinancialReportsRagDocument {
  readonly id: string;
  readonly source: 'admin-accounting-financial-reports';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordhash', 'token', 'accesstoken',
  'refreshtoken', 'secret', 'otp', 'aadhaar', 'pan', 'bankaccountnumber', 'ifsccode',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'userid', 'user_id', 'actorid', 'actor_id', 'memberid', 'member_id', 'staffid', 'staff_id',
  'phone_number', 'mobile_number', 'password_hash', 'full_name', 'actor_name',
]);

function redactInlinePii(text: string): string { return redactRagInlinePii(text); }

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return undefined;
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

/** Projects a single financial report record into a sanitized RAG document excluding PII and secrets. */
export function mapAdminAccountingFinancialReportsToRag(item: unknown, index = 0): AdminAccountingFinancialReportsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const start = typeof rec.startDate === 'string' && rec.startDate ? rec.startDate : 'ALL';
  const end = typeof rec.endDate === 'string' && rec.endDate ? rec.endDate : 'ALL';
  const id = sanitizeRagId(rec.id, `admin-accounting-financial-reports-${start}-${end}-${String(index)}`);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.totalIncomeMinor === 'string' && `Financial Report ${start}..${end}`) ||
    id;
  return { id, source: 'admin-accounting-financial-reports', title, summary: 'admin-accounting-financial-reports record ' + title, metadata };
}

/** Projects a list, single item, or envelope payload into RAG format while stripping sensitive fields. */
export function mapAdminAccountingFinancialReportsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminAccountingFinancialReportsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminAccountingFinancialReportsToRag(item, idx))
      : mapAdminAccountingFinancialReportsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminAccountingFinancialReportsToRag(payload, 0);
}
