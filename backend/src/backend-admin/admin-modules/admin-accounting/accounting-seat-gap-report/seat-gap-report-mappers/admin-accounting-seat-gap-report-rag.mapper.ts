// RESPONSIBILITY: AI/RAG structured projection mapper for admin-accounting-seat-gap-report (Rule 117).
// FLOW: AdminAccountingSeatGapReportQueryController -> admin-accounting-seat-gap-report-rag.mapper.ts -> sanitized output

export interface AdminAccountingSeatGapReportRagDocument {
  readonly id: string;
  readonly source: 'admin-accounting-seat-gap-report';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'accessToken',
  'refreshToken', 'secret', 'otp', 'aadhaar', 'pan', 'bankAccountNumber', 'ifscCode',
]);

/** Projects a seat-gap report summary into a sanitized RAG document excluding PII and secrets. */
export function mapAdminAccountingSeatGapReportToRag(item: unknown, index = 0): AdminAccountingSeatGapReportRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'admin-accounting-seat-gap-report-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.totalGapSeats === 'number' && `Seat Gap Report (${rec.totalGapSeats} seats)`) ||
    id;
  return { id, source: 'admin-accounting-seat-gap-report', title, summary: 'admin-accounting-seat-gap-report record ' + title, metadata };
}

/** Projects a list, single item, or envelope payload into RAG format while stripping sensitive fields. */
export function mapAdminAccountingSeatGapReportListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminAccountingSeatGapReportToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminAccountingSeatGapReportToRag(item, idx))
      : mapAdminAccountingSeatGapReportToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminAccountingSeatGapReportToRag(payload, 0);
}
