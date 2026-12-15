import { MANAGER_SEATS_HISTORY_API } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/config/manager_seats_history.url_config';
import type { ManagerSeatsHistoryRow } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/types/ManagerSeatsHistoryTypes';
import { apiFetch } from '@/lib/api';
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
    const envelope = response as { data?: unknown; success?: boolean; message?: string; error?: string };
    if (envelope.success === false) {
      throw new Error(envelope.error || envelope.message || 'Unable to load seats history data.');
    }
    if ('data' in response) {
      return recordArraySchema.parse(envelope.data);
    }
  }
  throw new Error('Unable to load seats history data.');
}

export async function fetchManagerSeatsHistory(): Promise<ManagerSeatsHistoryRow[]> {
  const raw = await fetchValidatedRecords(MANAGER_SEATS_HISTORY_API.HISTORY);
  return raw.map((item) => ({
    seatNo: requiredString(item, 'seatNo', 'seatNumber'), studentName: requiredString(item, 'studentName', 'student'), smartId: requiredString(item, 'smartId', 'studentId'), shift: requiredString(item, 'shift'),
    occupiedFrom: requiredString(item, 'occupiedFrom', 'startDate'), occupiedTill: requiredString(item, 'occupiedTill', 'endDate'), duration: optionalString(item, 'duration') ?? '—',
    reason: (item.reason === 'Admission' || item.reason === 'Seat Change' || item.reason === 'Shift Change' ? item.reason : typeof item.reason === 'string' && item.reason.trim() ? item.reason : 'unknown') as ManagerSeatsHistoryRow['reason'],
    status: optionalString(item, 'status') ?? 'Active',
  }));
}
