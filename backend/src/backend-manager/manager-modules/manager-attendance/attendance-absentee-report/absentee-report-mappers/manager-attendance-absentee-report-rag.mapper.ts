// RESPONSIBILITY: AI/RAG structured projection mapper for manager-attendance-absentee-report (Rule 117).
// FLOW: ManagerAttendanceAbsenteeReportCommandController | ManagerAttendanceAbsenteeReportQueryController -> manager-attendance-absentee-report-rag.mapper.ts -> mapped output

export interface ManagerAttendanceAbsenteeReportRagDocument {
  readonly id: string;
  readonly source: 'manager-attendance-absentee-report';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerAttendanceAbsenteeReportToRag(item: unknown, index = 0): ManagerAttendanceAbsenteeReportRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-attendance-absentee-report-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-attendance-absentee-report',
    title,
    summary: 'manager-attendance-absentee-report record ' + title,
    metadata,
  };
}

export function mapManagerAttendanceAbsenteeReportListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerAttendanceAbsenteeReportToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerAttendanceAbsenteeReportToRag(item, idx))
      : mapManagerAttendanceAbsenteeReportToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerAttendanceAbsenteeReportToRag(payload, 0);
}
