// RESPONSIBILITY: AI/RAG structured projection mapper for admin-members-blacklist (Rule 117).
// FLOW: AdminMembersBlacklistQueryController -> admin-members-blacklist-rag.mapper.ts -> PII-redacted output

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminMembersBlacklistRagDocument {
  readonly id: string;
  readonly source: 'admin-members-blacklist';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'id', 'email', 'phone', 'mobile', 'name', 'studentname', 'student_name', 'studentphone', 'studentemail',
  'memberid', 'member_id', 'libraryid', 'library_id', 'branch', 'branchid', 'branch_id', 'branchname', 'branch_name',
  'previousseat', 'previous_seat', 'reason', 'pardonreason', 'pardon_reason',
  'incidentdetails', 'incident_details', 'incidentnotes', 'incident_notes', 'incidentlocation', 'incident_location',
  'notes', 'evidencenotes', 'blacklistedby', 'blacklisted_by', 'pardonedby', 'pardoned_by', 'firrefno', 'fir_ref_no',
  'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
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
  if (Array.isArray(value)) return value.map((item) => scrubRagValue(item, depth + 1));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
        out[k] = scrubRagValue(scrubRagPayload(v), depth + 1);
      }
    }
    return out;
  }
  return value;
}

export function mapAdminMembersBlacklistToRag(item: unknown, index = 0): AdminMembersBlacklistRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = `admin-members-blacklist-${String(index)}`;
  const rawTitle = (typeof rec.severity === 'string' && `Blacklist (${rec.severity})`) || id;
  const title = redactInlinePii(rawTitle);
  return {
    id,
    source: 'admin-members-blacklist',
    title,
    summary: `admin-members-blacklist record ${title}`,
    metadata,
  };
}

export function mapAdminMembersBlacklistListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminMembersBlacklistToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminMembersBlacklistToRag(item, idx))
      : mapAdminMembersBlacklistToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminMembersBlacklistToRag(payload, 0);
}
