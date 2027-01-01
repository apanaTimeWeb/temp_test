// RESPONSIBILITY: AI/RAG structured projection mapper with recursive PII redaction for admin-finance-referrals (Rule 117).
// FLOW: AdminFinanceReferralsQueryController -> admin-finance-referrals-rag.mapper.ts -> RAG output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminFinanceReferralsRagDocument {
  readonly id: string;
  readonly source: 'admin-finance-referrals';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'referrerphone', 'referreremail', 'referrercode', 'referrername', 'referrer_name',
  'referredmembernames', 'referred_member_names', 'mobile', 'contact', 'notes',
  'studentupi', 'student_upi', 'utrreference', 'utr_reference',
  'authorizedby', 'authorized_by', 'invoicecreditnote', 'invoice_credit_note',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'tenantid', 'tenant_id',
  'referralid', 'referral_id', 'referrermemberid', 'referrer_member_id', 'referredmemberid', 'referred_member_id',
  'latestvoucher', 'latest_voucher', 'seatcode', 'seat_code',
  'password', 'passwordhash', 'token', 'secret', 'apikey', 'otp', 'aadhaar', 'pan',
  'address', 'bankaccount', 'upiid', 'cardnumber',
]);

function deepScrubReferralsRag(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(deepScrubReferralsRag);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (PII_KEYS_LOWER.has(k.toLowerCase()) || isCanonicalRagPiiKey(k)) continue;
      out[k] = deepScrubReferralsRag(scrubRagPayload(v));
    }
    return out;
  }
  return value;
}

export function mapAdminFinanceReferralsToRag(item: unknown, index = 0): AdminFinanceReferralsRagDocument {
  const metadata = deepScrubReferralsRag(item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `admin-finance-referrals-${String(index)}`);
  const title =
    redactRagInlinePii((typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id);
  return {
    id,
    source: 'admin-finance-referrals',
    title,
    summary: `admin-finance-referrals record ${title}`,
    metadata,
  };
}

export function mapAdminFinanceReferralsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminFinanceReferralsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminFinanceReferralsToRag(item, idx))
      : mapAdminFinanceReferralsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminFinanceReferralsToRag(payload, 0);
}
