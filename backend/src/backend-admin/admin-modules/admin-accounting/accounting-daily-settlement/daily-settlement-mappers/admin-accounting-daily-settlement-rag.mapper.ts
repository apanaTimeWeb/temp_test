// RESPONSIBILITY: AI/RAG structured projection mapper for admin-accounting-daily-settlement (Rule 117).
// FLOW: AdminAccountingDailySettlementQueryController -> admin-accounting-daily-settlement-rag.mapper.ts -> sanitized output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminAccountingDailySettlementRagDocument {
  readonly id: string;
  readonly source: 'admin-accounting-daily-settlement';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'phone_number', 'mobile', 'mobile_number', 'password', 'passwordhash', 'password_hash', 'token', 'accesstoken', 'refreshtoken',
  'secret', 'otp', 'aadhaar', 'pan', 'bankaccountnumber', 'ifsccode', 'ifsc', 'upiid',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'actorid', 'actor_id', 'userid', 'user_id', 'managerid', 'manager_id', 'staffid', 'staff_id',
  'submittedby', 'submitted_by', 'verifiedby', 'verified_by', 'approvedby', 'approved_by', 'closedby', 'closed_by',
  'name', 'fullname', 'full_name', 'managername', 'manager_name', 'staffname', 'staff_name', 'actorname', 'actor_name',
  'submittedbyname', 'verifiedbyname', 'notes', 'remarks', 'managernotes', 'manager_notes', 'adminnotes', 'admin_notes',
  'discrepancyreason', 'discrepancy_reason',
  'bankslipurl', 'bank_slip_url', 'bankdepositslipurl', 'bank_deposit_slip_url', 'bankreferencenumber', 'bank_reference_number',
  'slipurl', 'slip_url', 'receipturl', 'receipt_url',
]);

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactRagInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => scrubRagValue(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = scrubRagValue(scrubRagPayload(v, 5, PII_KEYS_LOWER), depth + 1);
    }
  }
  return out;
}

/**
 * Projects a single settlement/KPI object into a sanitized RAG document excluding PII and secrets.
 */
export function mapAdminAccountingDailySettlementToRag(item: unknown, index = 0): AdminAccountingDailySettlementRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, 'admin-accounting-daily-settlement-' + String(index));
  const title =
    redactRagInlinePii((typeof rec.shiftName === 'string' && typeof rec.settlementDate === 'string' && `${rec.settlementDate} ${rec.shiftName}`) ||
    (typeof rec.settlementDate === 'string' && rec.settlementDate) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id);
  return {
    id,
    source: 'admin-accounting-daily-settlement',
    title,
    summary: 'admin-accounting-daily-settlement record ' + title,
    metadata,
  };
}

/**
 * Projects a list, single item, or envelope payload into RAG format while stripping sensitive fields.
 */
export function mapAdminAccountingDailySettlementListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminAccountingDailySettlementToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminAccountingDailySettlementToRag(item, idx))
      : mapAdminAccountingDailySettlementToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminAccountingDailySettlementToRag(payload, 0);
}
