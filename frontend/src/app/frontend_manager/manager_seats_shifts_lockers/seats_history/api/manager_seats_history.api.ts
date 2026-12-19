import { MANAGER_SEATS_HISTORY_API } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/config/manager_seats_history.url_config';
import type { ManagerSeatsHistoryRow } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/types/ManagerSeatsHistoryTypes';
import { apiFetch } from '@/lib/api';
import { logger } from '@/lib/logger';
import { z } from 'zod';

const recordSchema = z.record(z.string(), z.unknown());
const recordArraySchema = z.array(recordSchema);
function requiredString(record: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) { const value = record[key]; if (typeof value === 'string' && value.trim()) return value; }
  throw new Error(`Invalid seats history response: missing ${keys.join(' or ')}.`);
}
function optionalString(record: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const key of keys) { const value = record[key]; if (typeof value === 'string' && value.trim()) return value; }
  return undefined;
}

async function fetchValidatedRecords(endpoint: string): Promise<Record<string, unknown>[]> {
  const response = await apiFetch<unknown>(endpoint);
  if (Array.isArray(response)) {
    return recordArraySchema.parse(response);
  }
  if (response && typeof response === 'object') {
    const envelope = response as { data?: unknown; success?: boolean; errorCode?: string; statusCode?: number; requestId?: string };
    if (envelope.success === false) {
      logger.warn('Seats history API returned failure envelope', {
        errorCode: envelope.errorCode,
        statusCode: envelope.statusCode,
        requestId: envelope.requestId,
      });
      throw new Error('Unable to load seats history data.');
    }
    if ('data' in response) {
      return recordArraySchema.parse(envelope.data);
    }
  }
  throw new Error('Unable to load seats history data.');
}

function normalizeHistoryReason(raw: unknown): ManagerSeatsHistoryRow['reason'] {
  if (typeof raw !== 'string' || !raw.trim()) return 'unknown';
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();
  if (lower === 'admission' || lower === 'new admission') return 'Admission';
  if (lower === 'seat swap' || lower === 'seat change') return 'Seat Change';
  if (lower === 'shift change' || lower === 'shift migration') return 'Shift Change';
  return trimmed as ManagerSeatsHistoryRow['reason'];
}

function normalizeHistoryStatus(raw: string | undefined): string {
  if (!raw) return 'Active';
  const upper = raw.trim().toUpperCase();
  if (upper === 'ACTIVE') return 'Active';
  if (upper === 'COMPLETED' || upper === 'RELEASED' || upper === 'EXPIRED') return 'Expired';
  if (upper === 'SUSPENDED') return 'Suspended';
  return raw;
}

export async function fetchManagerSeatsHistory(): Promise<ManagerSeatsHistoryRow[]> {
  const raw = await fetchValidatedRecords(MANAGER_SEATS_HISTORY_API.HISTORY);
  return raw.map((item) => ({
    seatNo: requiredString(item, 'seatNo', 'seatNumber'),
    studentName: requiredString(item, 'studentName', 'student'),
    smartId: requiredString(item, 'smartId', 'studentId'),
    shift: requiredString(item, 'shift'),
    occupiedFrom: requiredString(item, 'occupiedFrom', 'startDate'),
    occupiedTill: requiredString(item, 'occupiedTill', 'endDate'),
    duration: optionalString(item, 'duration') ?? '—',
    reason: normalizeHistoryReason(item.reason),
    status: normalizeHistoryStatus(optionalString(item, 'status')),
  }));
}
