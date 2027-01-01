// RESPONSIBILITY: Envelope-preserving AI/RAG mapper stripping referrer/referred PII (Rule 117).
// FLOW: QueryController -> manager-members-referral-bonus-rag.mapper.ts -> RAG response envelope

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerMembersReferralBonusRagDocument {
  readonly id: string;
  readonly source: 'manager-members-referral-bonus';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'referrer', 'referred', 'referrername', 'referrer_name',
  'referredmembername', 'referred_member_name', 'referredmembernames', 'referred_member_names',
  'name', 'studentname', 'smartid', 'membercode', 'member_code',
  'memberid', 'member_id', 'branchid', 'branch_id', 'libraryid', 'library_id',
  'referrermemberid', 'referrer_member_id', 'referredmemberid', 'referred_member_id',
  'latestvoucher', 'latest_voucher', 'notes', 'latestnotes', 'latest_notes',
  'utrreference', 'utr_reference', 'studentupi', 'student_upi',
  'authorizedby', 'authorized_by', 'invoicecreditnote', 'invoice_credit_note',
  'seatcode', 'seat_code',
  'password', 'passwordhash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'address',
]);

function deepScrubReferralBonusRag(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(deepScrubReferralBonusRag);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (PII_KEYS_LOWER.has(k.toLowerCase()) || isCanonicalRagPiiKey(k)) continue;
      out[k] = deepScrubReferralBonusRag(scrubRagPayload(v));
    }
    return out;
  }
  return value;
}

export function mapManagerMembersReferralBonusToRag(
  item: unknown,
  index = 0,
): ManagerMembersReferralBonusRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = deepScrubReferralBonusRag(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-members-referral-bonus-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.status === 'string' && rec.status.trim()) ||
    (typeof rec.method === 'string' && rec.method.trim()) ||
    id);
  return {
    id,
    source: 'manager-members-referral-bonus',
    title,
    summary: `manager-members-referral-bonus record ${title}`,
    metadata,
  };
}

export function mapManagerMembersReferralBonusListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerMembersReferralBonusToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerMembersReferralBonusToRag(item, idx))
      : mapManagerMembersReferralBonusToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerMembersReferralBonusToRag(payload, 0);
}
