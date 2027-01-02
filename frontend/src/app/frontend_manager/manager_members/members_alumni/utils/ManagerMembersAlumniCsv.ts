import { fetchManagerAlumniRecords } from '@/app/frontend_manager/manager_members/members_alumni/api/manager_members_alumni.api';
import type { MembersAlumniRow } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import { parseAlumniArrayPayload } from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniFormatting';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CSV_EXPORT_PAGE_LIMIT = 100;
const CSV_EXPORT_MAX_PAGES = 10;

/** Safely serializes untrusted CSV values for spreadsheet consumers. */
export function sanitizeManagerAlumniCsvCell(value: unknown): string {
  const text = String(value ?? '');
  // A leading apostrophe prevents spreadsheet formula evaluation, including when
  // a formula marker is preceded by whitespace, control characters (TAB/CR/LF), or a BOM.
  const safe = /^[\t\r\n\u0000-\u0020\uFEFF]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** Masks phone digits as XX****XXXX for UI rows and CSV exports. */
export function maskAlumniPhoneForDisplay(phone: string | null | undefined): string {
  const cleanPhone = String(phone ?? '').replace(/\D/g, '');
  return cleanPhone.length >= 6 ? `${cleanPhone.slice(0, 2)}****${cleanPhone.slice(-4)}` : cleanPhone ? '••••' : '—';
}

/** Returns public Smart ID or a short 8-char uppercase prefix instead of exposing a raw 36-char UUID. */
export function formatAlumniExportId(record: { id: string; smartId?: string | null }): string {
  const smart = record.smartId?.trim();
  if (smart) return smart;
  const raw = record.id.trim();
  return UUID_PATTERN.test(raw) ? raw.slice(0, 8).toUpperCase() : raw;
}

/** Fetches up to 10 pages (1,000 rows) of filtered alumni records for full-scope CSV export. */
export async function fetchAllFilteredAlumniForCsv(params: {
  search?: string;
  year?: string;
  status?: string;
  examStatus?: string;
}): Promise<{ ok: boolean; rows: MembersAlumniRow[]; truncated: boolean; message?: string; statusCode?: number; errorCode?: string }> {
  const rows: MembersAlumniRow[] = [];
  let totalAvailable = 0;
  for (let p = 1; p <= CSV_EXPORT_MAX_PAGES; p += 1) {
    const res = await fetchManagerAlumniRecords({
      page: p,
      limit: CSV_EXPORT_PAGE_LIMIT,
      ...(params.search ? { search: params.search } : {}),
      ...(params.year ? { year: params.year } : {}),
      ...(params.status ? { status: params.status } : {}),
      ...(params.examStatus ? { examStatus: params.examStatus } : {}),
    });
    if (!res.success) {
      return { ok: false, rows: [], truncated: false, message: res.message, statusCode: res.statusCode, errorCode: res.errorCode };
    }
    const chunk = parseAlumniArrayPayload(res.data) as MembersAlumniRow[];
    const metaTotal = (res.meta as { total?: number } | undefined)?.total;
    totalAvailable = typeof metaTotal === 'number' && Number.isFinite(metaTotal) ? metaTotal : totalAvailable;
    rows.push(...chunk);
    if (chunk.length < CSV_EXPORT_PAGE_LIMIT || (totalAvailable > 0 && rows.length >= totalAvailable)) break;
  }
  return { ok: true, rows, truncated: totalAvailable > rows.length };
}
