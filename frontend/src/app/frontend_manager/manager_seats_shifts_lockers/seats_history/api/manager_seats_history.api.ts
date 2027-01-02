import { StatusCodes } from 'http-status-codes';
import { MANAGER_SEATS_HISTORY_API } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/config/manager_seats_history.url_config';
import type { ManagerSeatsHistoryRow } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/types/ManagerSeatsHistoryTypes';
import { SeatsHistoryApiError } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/utils/ManagerSeatsHistoryFormatting';
import { apiFetch } from '@/lib/api';
import { logger } from '@/lib/logger';
import { z } from 'zod';

const HISTORY_PAGE_LIMIT = 100;
const HISTORY_MAX_PAGES = 10;

const recordSchema = z.record(z.string(), z.unknown());
const recordArraySchema = z.array(recordSchema);

function optionalString(record: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value;
  }
  return undefined;
}

interface ValidatedPage {
  rows: Record<string, unknown>[];
  hasNextPage: boolean;
}

async function fetchValidatedPage(endpoint: string): Promise<ValidatedPage> {
  const response = await apiFetch<unknown>(endpoint);
  if (Array.isArray(response)) return { rows: recordArraySchema.parse(response), hasNextPage: false };
  if (response && typeof response === 'object') {
    const env = response as { data?: unknown; meta?: { hasNextPage?: boolean }; success?: boolean; message?: string; errorCode?: string; statusCode?: number; requestId?: string };
    if (env.success === false) {
      logger.warn('Seats history API returned failure envelope', { errorCode: env.errorCode, statusCode: env.statusCode, requestId: env.requestId });
      const safeMsg = env.statusCode !== undefined && env.statusCode >= StatusCodes.BAD_REQUEST && env.statusCode < StatusCodes.INTERNAL_SERVER_ERROR && env.statusCode !== StatusCodes.UNAUTHORIZED && typeof env.message === 'string' && env.message.trim()
        ? env.message.trim()
        : 'Unable to load seats history data.';
      throw new SeatsHistoryApiError(safeMsg, env.statusCode, env.errorCode);
    }
    if ('data' in response) return { rows: recordArraySchema.parse(env.data), hasNextPage: env.meta?.hasNextPage === true };
  }
  throw new SeatsHistoryApiError('Unable to load seats history data.', StatusCodes.BAD_GATEWAY, 'INVALID_RESPONSE_SCHEMA');
}

function normalizeHistoryReason(raw: unknown): ManagerSeatsHistoryRow['reason'] {
  if (typeof raw !== 'string' || !raw.trim()) return 'unknown';
  const trimmed = raw.trim();
  const normalized = trimmed.replaceAll('_', ' ').replace(/\s+/g, ' ');
  const lower = normalized.toLowerCase();
  if (lower === 'admission' || lower === 'new admission') return 'Admission';
  if (lower === 'group admission') return 'Group Admission';
  if (lower === 'seat swap' || lower === 'seat change') return 'Seat Change';
  if (lower === 'shift change' || lower === 'shift migration') return 'Shift Change';
  if (normalized === normalized.toUpperCase() && /[A-Z]/.test(normalized)) {
    return normalized
      .toLowerCase()
      .replace(/\b[a-z]/g, (ch) => ch.toUpperCase()) as ManagerSeatsHistoryRow['reason'];
  }
  return normalized as ManagerSeatsHistoryRow['reason'];
}

function normalizeHistoryStatus(raw: string | undefined): string {
  if (!raw) return 'Active';
  const upper = raw.trim().toUpperCase();
  if (upper === 'ACTIVE') return 'Active';
  if (upper === 'COMPLETED') return 'Completed';
  if (upper === 'RELEASED') return 'Released';
  if (upper === 'EXPIRED') return 'Expired';
  if (upper === 'SUSPENDED') return 'Suspended';
  return raw;
}

export interface FetchManagerSeatsHistoryParams {
  dateFrom?: string;
  dateTo?: string;
}

export async function fetchManagerSeatsHistory(params?: FetchManagerSeatsHistoryParams): Promise<ManagerSeatsHistoryRow[]> {
  const all: Record<string, unknown>[] = [];
  for (let page = 1; page <= HISTORY_MAX_PAGES; page += 1) {
    const qs = new URLSearchParams({ page: String(page), limit: String(HISTORY_PAGE_LIMIT) });
    if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params?.dateTo) qs.set('dateTo', params.dateTo);
    const result = await fetchValidatedPage(`${MANAGER_SEATS_HISTORY_API.HISTORY}?${qs.toString()}`);
    all.push(...result.rows);
    if (!result.hasNextPage || result.rows.length === 0) break;
  }
  return all.map((item) => ({
    id: optionalString(item, 'id'),
    seatNo: optionalString(item, 'seatNo', 'seatNumber') ?? '',
    studentName: optionalString(item, 'studentName', 'student') ?? '',
    smartId: optionalString(item, 'smartId', 'studentId') ?? '',
    shift: optionalString(item, 'shift') ?? '',
    occupiedFrom: optionalString(item, 'occupiedFrom', 'startDate') ?? '',
    occupiedTill: optionalString(item, 'occupiedTill', 'endDate') ?? '',
    duration: optionalString(item, 'duration') ?? '',
    reason: normalizeHistoryReason(item.reason),
    status: normalizeHistoryStatus(optionalString(item, 'status')),
    ...(item.isDeleted === true ? { isDeleted: true } : {}),
    ...(item.isTransferred === true ? { isTransferred: true } : {}),
  }));
}
