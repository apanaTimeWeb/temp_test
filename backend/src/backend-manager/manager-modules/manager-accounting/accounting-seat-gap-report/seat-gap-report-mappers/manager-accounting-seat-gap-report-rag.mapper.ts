// RESPONSIBILITY: AI/RAG structured projection mapper for manager-accounting-seat-gap-report (Rule 117).
// FLOW: ManagerAccountingSeatGapReportQueryController -> manager-accounting-seat-gap-report-rag.mapper.ts -> mapped output

export interface ManagerAccountingSeatGapReportRagDocument {
  readonly id: string;
  readonly source: 'manager-accounting-seat-gap-report';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerAccountingSeatGapReportToRag(item: unknown, index = 0): ManagerAccountingSeatGapReportRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-accounting-seat-gap-report-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-accounting-seat-gap-report',
    title,
    summary: 'manager-accounting-seat-gap-report record ' + title,
    metadata,
  };
}

export function mapManagerAccountingSeatGapReportListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerAccountingSeatGapReportToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerAccountingSeatGapReportToRag(item, idx))
      : mapManagerAccountingSeatGapReportToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerAccountingSeatGapReportToRag(payload, 0);
}
