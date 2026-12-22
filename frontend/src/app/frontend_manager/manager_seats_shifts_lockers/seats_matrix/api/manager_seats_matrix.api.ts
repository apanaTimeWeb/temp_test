import { MANAGER_SEATS_MATRIX_API } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/config/manager_seats_matrix.url_config';
import type {
  ManagerSeatsMatrixAllocationRow,
  RegisteredStudentCandidate,
  SeatData,
  SeatMatrixBranchShift,
  SeatMatrixHistoryEntry,
  ShiftType,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { normalizeManagerSeatMatrixStatus } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixMatrixStatus';
import { normalizeManagerSeatsAllocationStatus } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixStatusNormalization';
import { SeatsMatrixApiError } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixFormatting';
import { apiFetch } from '@/lib/api';
import { logger } from '@/lib/logger';
import { z } from 'zod';

export async function releaseManagerMatrixSeat(seatId: string, idempotencyKey: string) {
  return apiFetch<unknown>(MANAGER_SEATS_MATRIX_API.SEAT_RELEASE(seatId), {
    method: 'PATCH',
    idempotencyKey,
  });
}

export async function createManagerMatrixSeat(
  body: { seatCode: string; wing?: string; status?: 'FREE' | 'MAINTENANCE' },
  idempotencyKey: string,
) {
  return apiFetch<unknown>(MANAGER_SEATS_MATRIX_API.SEAT_CREATE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function updateManagerMatrixSeat(
  seatId: string,
  body: { status?: 'FREE' | 'MAINTENANCE'; wing?: string; maintenanceNote?: string },
  idempotencyKey: string,
) {
  return apiFetch<unknown>(MANAGER_SEATS_MATRIX_API.SEAT_UPDATE(seatId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function swapManagerMatrixSeats(
  body: { sourceSeatId: string; targetSeatId: string; reason?: string },
  idempotencyKey: string,
) {
  return apiFetch<unknown>(MANAGER_SEATS_MATRIX_API.SEAT_SWAP, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function allocateManagerMatrixSeat(
  body: {
    branchId?: string;
    seatId: string;
    memberId: string;
    shiftId?: string;
    shiftName?: string;
  },
  idempotencyKey: string,
) {
  return apiFetch<unknown>(MANAGER_SEATS_MATRIX_API.SEAT_ALLOCATE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

const recordSchema = z.record(z.string(), z.unknown());
const recordArraySchema = z.array(recordSchema);
function requiredString(record: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) { const value = record[key]; if (typeof value === 'string' && value.trim()) return value; }
  throw new SeatsMatrixApiError(`Invalid seats/shifts/lockers response: missing ${keys.join(' or ')}.`, 502, 'INVALID_RESPONSE_SCHEMA');
}
function optionalString(record: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const key of keys) { const value = record[key]; if (typeof value === 'string' && value.trim()) return value; }
  return undefined;
}
function requiredFiniteNumber(record: Record<string, unknown>, ...keys: string[]): number {
  for (const key of keys) { const value = record[key]; if (typeof value === 'number' && Number.isFinite(value)) return value; }
  throw new SeatsMatrixApiError(`Invalid seats/shifts/lockers response: missing finite numeric field ${keys.join(' or ')}.`, 502, 'INVALID_RESPONSE_SCHEMA');
}
function statusLabel(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return 'unknown';
  return normalizeManagerSeatsAllocationStatus(value);
}

async function fetchValidatedRecords(endpoint: string): Promise<Record<string, unknown>[]> {
  const response = await apiFetch<unknown>(endpoint);
  if (Array.isArray(response)) {
    return recordArraySchema.parse(response);
  }
  if (response && typeof response === 'object') {
    const envelope = response as { data?: unknown; success?: boolean; errorCode?: string; statusCode?: number; requestId?: string };
    if (envelope.success === false) {
      logger.warn('Seats matrix API returned failure envelope', {
        errorCode: envelope.errorCode,
        statusCode: envelope.statusCode,
        requestId: envelope.requestId,
      });
      throw new SeatsMatrixApiError('Unable to load seats/shifts/lockers data.', envelope.statusCode, envelope.errorCode);
    }
    if ('data' in response) {
      return recordArraySchema.parse(envelope.data);
    }
  }
  throw new SeatsMatrixApiError('Unable to load seats/shifts/lockers data.', 502, 'INVALID_RESPONSE_SCHEMA');
}

function normalizeGenderValue(raw: unknown): 'Male' | 'Female' | undefined {
  const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (value === 'female' || value === 'f') return 'Female';
  if (value === 'male' || value === 'm') return 'Male';
  return undefined;
}

export async function fetchManagerSeatsMatrix(): Promise<SeatData[]> {
  const raw = await fetchValidatedRecords(MANAGER_SEATS_MATRIX_API.SEAT_MATRIX);
  return raw.map((item) => {
    const student = optionalString(item, 'studentName', 'student');
    const studentGender = normalizeGenderValue(item.studentGender ?? item.gender);
    const seatId = requiredString(item, 'seatNumber', 'seatCode', 'id').replace(/^S-/, '');
    const resolvedWing = optionalString(item, 'wing', 'zoneLabel');
    return {
      uuid: optionalString(item, 'uuid', 'id'),
      id: seatId,
      status: normalizeManagerSeatMatrixStatus(item.status, item),
      student,
      studentGender,
      smartId: optionalString(item, 'smartId'),
      shift: optionalString(item, 'shift'),
      expiry: optionalString(item, 'expiry', 'expiryDate'),
      wing: resolvedWing,
    };
  });
}
export async function fetchManagerSeatMatrixAllocations(): Promise<ManagerSeatsMatrixAllocationRow[]> {
  const raw = await fetchValidatedRecords(MANAGER_SEATS_MATRIX_API.ALLOCATIONS);
  return raw.map((item) => ({
    id: requiredString(item, 'id'), studentName: requiredString(item, 'studentName', 'student'), smartId: requiredString(item, 'smartId', 'studentId'),
    seatNo: requiredString(item, 'seatNo', 'seatNumber'), shift: requiredString(item, 'shift'),
    customSlots: optionalString(item, 'customSlots', 'slots') ?? '—', lockerNo: optionalString(item, 'lockerNo', 'lockerNumber') ?? '—',
    validFrom: requiredString(item, 'validFrom', 'startDate'), validTill: requiredString(item, 'validTill', 'endDate'),
    daysLeft: requiredFiniteNumber(item, 'daysLeft'), status: statusLabel(item.status) as ManagerSeatsMatrixAllocationRow['status'],
  }));
}

function normalizeCandidateShift(raw?: string): ShiftType {
  return raw?.trim() || '';
}

export async function fetchManagerSeatMatrixCandidates(): Promise<RegisteredStudentCandidate[]> {
  const raw = await fetchValidatedRecords(MANAGER_SEATS_MATRIX_API.CANDIDATES);
  return raw.map((item) => ({
    id: requiredString(item, 'id'),
    name: requiredString(item, 'name'),
    smartId: optionalString(item, 'smartId') ?? optionalString(item, 'id') ?? '',
    phone: optionalString(item, 'phone') ?? '',
    preferredShift: normalizeCandidateShift(optionalString(item, 'preferredShift')),
    exam: optionalString(item, 'exam') ?? '',
    gender: normalizeGenderValue(item.gender) ?? 'Male',
    photoUrl: optionalString(item, 'photoUrl'),
  }));
}

export async function fetchManagerSeatMatrixShifts(): Promise<SeatMatrixBranchShift[]> {
  const raw = await fetchValidatedRecords(MANAGER_SEATS_MATRIX_API.SHIFTS);
  return raw.map((item) => ({
    id: requiredString(item, 'id'),
    name: requiredString(item, 'name'),
    startTime: optionalString(item, 'startTime') ?? '',
    endTime: optionalString(item, 'endTime') ?? '',
    capacity: requiredFiniteNumber(item, 'capacity'),
    active: item.active !== false,
  }));
}

export async function fetchManagerSeatHistory(seatUuid: string): Promise<SeatMatrixHistoryEntry[]> {
  const raw = await fetchValidatedRecords(MANAGER_SEATS_MATRIX_API.SEAT_HISTORY(seatUuid));
  return raw.map((item) => ({
    id: requiredString(item, 'id'),
    studentName: optionalString(item, 'studentName') ?? '',
    smartId: optionalString(item, 'smartId') ?? '',
    shiftName: optionalString(item, 'shiftName') ?? '',
    occupiedFrom: optionalString(item, 'occupiedFrom') ?? '',
    occupiedTill: optionalString(item, 'occupiedTill') ?? null,
    durationDays: typeof item.durationDays === 'number' ? item.durationDays : 0,
    reason: optionalString(item, 'reason') ?? '',
    status: optionalString(item, 'status') ?? '',
  }));
}
