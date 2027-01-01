// RESPONSIBILITY: AI/RAG structured projection mapper for manager-accounting-daily-settlement (Rule 117).
// FLOW: ManagerAccountingDailySettlementQueryController -> manager-accounting-daily-settlement-rag.mapper.ts -> sanitized RAG output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerAccountingDailySettlementRagDocument {
  readonly id: string;
  readonly source: 'manager-accounting-daily-settlement';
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
  'notes', 'remarks', 'managernotes', 'manager_notes', 'adminnotes', 'admin_notes',
  'discrepancyreason', 'discrepancy_reason',
  'bankslipurl', 'bank_slip_url', 'bankdepositslipurl', 'bank_deposit_slip_url', 'bankreferencenumber', 'bank_reference_number',
  'slipurl', 'slip_url', 'receipturl', 'receipt_url',
]);

function scrubSettlementRag(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactRagInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => scrubSettlementRag(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = scrubRagPayload(scrubSettlementRag(v, depth + 1));
    }
  }
  return out;
}

/**
 * Projects a single daily settlement or KPI record into a token-lean, PII-stripped RAG document.
 */
export function mapManagerAccountingDailySettlementToRag(item: unknown, index = 0): ManagerAccountingDailySettlementRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubSettlementRag(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-accounting-daily-settlement-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.shiftName === 'string' && rec.shiftName) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id);
  const datePart = typeof rec.settlementDate === 'string' ? ` on ${rec.settlementDate}` : '';
  const statusPart = typeof rec.status === 'string' ? ` (${rec.status})` : '';
  return {
    id,
    source: 'manager-accounting-daily-settlement',
    title,
    summary: `daily settlement ${title}${datePart}${statusPart}`,
    metadata,
  };
}

/**
 * Projects a list, single item, or ApiSuccess envelope into RAG projection format.
 */
export function mapManagerAccountingDailySettlementListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerAccountingDailySettlementToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerAccountingDailySettlementToRag(item, idx))
      : mapManagerAccountingDailySettlementToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerAccountingDailySettlementToRag(payload, 0);
}
