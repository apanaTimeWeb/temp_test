import { ADMIN_ACCOUNTS_SEAT_GAP_REPORT_API } from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/config/admin_accounts_seat_gap_report.url_config';
import type {
  AdminAccountingSeatGapReportResult,
  AdminAccountingSeatGapRow,
} from '@/app/frontend_admin/admin_accounting/accounts_seat_gap_report/types/AdminAccountsSeatGapReportTypes';
import { apiFetch } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { displayValue } from '@/lib/display_value';
import { z } from 'zod';

const RawSeatGapRowSchema = z.object({
  seatId: z.union([z.string(), z.number()]).optional(),
  seatCode: z.string().nullable().optional(),
  floorLabel: z.string().nullable().optional(),
  shiftName: z.string().nullable().optional(),
  lastOccupiedDate: z.string().nullable().optional(),
  gapDays: z.coerce.number().finite().optional(),
  estimatedDailyRateMinor: z.coerce.number().finite().optional(),
  revenueLossMinor: z.coerce.number().finite().optional(),
  currency: z.string().regex(/^[A-Za-z]{3}$/).nullable().optional(),
  status: z.string().nullable().optional(),
  branchId: z.string().nullable().optional(),
  branchName: z.string().nullable().optional(),
}).passthrough();

const RawSeatGapPayloadSchema = z.object({
  currency: z.string().regex(/^[A-Za-z]{3}$/).optional(),
  totalMatchingSeats: z.coerce.number().finite().nonnegative().optional(),
  isTruncated: z.boolean().optional(),
  rows: z.array(RawSeatGapRowSchema).optional(),
}).passthrough();

export async function fetchAdminSeatGapReportWithMeta(params?: {
  branchId?: string;
  shift?: string;
  status?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}): Promise<AdminAccountingSeatGapReportResult> {
  const qs = new URLSearchParams();
  if (params?.branchId && params.branchId !== 'all' && params.branchId !== 'ALL') {
    qs.set('branchId', params.branchId);
  }
  if (params?.shift && params.shift !== 'all') {
    qs.set('shift', params.shift);
  }
  if (params?.status && params.status !== 'all') {
    qs.set('status', params.status);
  }
  if (params?.search?.trim()) {
    qs.set('search', params.search.trim());
  }
  if (params?.startDate) {
    qs.set('startDate', params.startDate);
  }
  if (params?.endDate) {
    qs.set('endDate', params.endDate);
  }
  const url = qs.toString()
    ? `${ADMIN_ACCOUNTS_SEAT_GAP_REPORT_API.SEAT_GAP}?${qs.toString()}`
    : ADMIN_ACCOUNTS_SEAT_GAP_REPORT_API.SEAT_GAP;

  const res = await apiFetch<unknown>(url, { method: 'GET' });
  if (!res.success) {
    throw new ApiResponseError(res.message || 'Failed to load seat gap report', {
      errorCode: res.errorCode,
      statusCode: res.statusCode,
      requestId: res.requestId,
      validationErrors: res.validationErrors,
    });
  }

  const parsed = RawSeatGapPayloadSchema.safeParse(res.data);
  if (!parsed.success) {
    throw new Error('Invalid seat gap report payload returned from server.');
  }

  const rawPayloadCurrency = parsed.data.currency?.trim().toUpperCase();
  const reportCurrency = rawPayloadCurrency && /^[A-Z]{3}$/.test(rawPayloadCurrency) ? rawPayloadCurrency : 'INR';

  const rows: AdminAccountingSeatGapRow[] = (parsed.data.rows ?? []).map((r) => {
    const lastOcc = String(r.lastOccupiedDate ?? '').slice(0, 10) || '—';
    const revLossMinor = typeof r.revenueLossMinor === 'number' && Number.isFinite(r.revenueLossMinor) ? r.revenueLossMinor : 0;
    const dailyMinor = typeof r.estimatedDailyRateMinor === 'number' && Number.isFinite(r.estimatedDailyRateMinor) ? Math.round(r.estimatedDailyRateMinor) : undefined;
    const gapDays = typeof r.gapDays === 'number' && Number.isFinite(r.gapDays) ? r.gapDays : 0;
    const rowCurrencyRaw = r.currency?.trim().toUpperCase();
    const rowCurrency = rowCurrencyRaw && /^[A-Z]{3}$/.test(rowCurrencyRaw) ? rowCurrencyRaw : reportCurrency;
    return {
      seatId: r.seatId !== undefined ? String(r.seatId) : undefined,
      seatNo: displayValue(r.seatCode ?? r.seatId),
      floor: displayValue(r.floorLabel),
      shift: displayValue(r.shiftName, 'Unassigned'),
      lastOccupied: lastOcc,
      gapDays,
      estimatedDailyRateMinor: dailyMinor,
      revenueLoss: Math.round(revLossMinor),
      currency: rowCurrency,
      status: r.status === 'maintenance' ? 'maintenance' : 'vacant',
      branchId: r.branchId ? String(r.branchId) : undefined,
      branch: r.branchName ? String(r.branchName) : undefined,
    };
  });
  const totalMatchingSeats = parsed.data.totalMatchingSeats !== undefined
    ? Math.max(rows.length, Math.trunc(parsed.data.totalMatchingSeats))
    : rows.length;
  return {
    rows,
    totalMatchingSeats,
    isTruncated: Boolean(parsed.data.isTruncated || totalMatchingSeats > rows.length),
    currency: reportCurrency,
  };
}

export async function fetchAdminSeatGapReport(params?: {
  branchId?: string;
  shift?: string;
  status?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}): Promise<AdminAccountingSeatGapRow[]> {
  const result = await fetchAdminSeatGapReportWithMeta(params);
  return result.rows;
}
