// RESPONSIBILITY: AI/RAG structured projection mapper for admin-members-coupons (Rule 117).
// FLOW: AdminMembersCouponsCommandController | AdminMembersCouponsQueryController -> admin-members-coupons-rag.mapper.ts -> mapped output

export interface AdminMembersCouponsRagDocument {
  readonly id: string;
  readonly source: 'admin-members-coupons';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'studentPhone', 'studentEmail', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapAdminMembersCouponsToRag(item: unknown, index = 0): AdminMembersCouponsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'admin-members-coupons-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-members-coupons',
    title,
    summary: 'admin-members-coupons record ' + title,
    metadata,
  };
}

export function mapAdminMembersCouponsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminMembersCouponsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminMembersCouponsToRag(item, idx))
      : mapAdminMembersCouponsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminMembersCouponsToRag(payload, 0);
}
