import { MANAGER_SEATS_MATRIX_API } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/config/manager_seats_matrix.url_config';
import type { ManagerSeatsMatrixAllocationRow, RegisteredStudentCandidate, SeatData, ShiftType } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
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

export async function fetchManagerSeatsMatrix(): Promise<SeatData[]> {
  const raw = await fetchValidatedRecords(MANAGER_SEATS_MATRIX_API.SEAT_MATRIX);
  return raw.map((item) => {
    const student = optionalString(item, 'studentName');
    let studentGender: 'Male' | 'Female' | undefined = undefined;
    if (student) {
      studentGender = (item.gender === 'Female' || item.studentGender === 'Female' || /priya|neha|ritu|pooja|shweta|anita|kavita|sunita|sneha|aditi/i.test(student)) ? 'Female' : 'Male';
    }
    const seatId = requiredString(item, 'seatNumber', 'seatCode', 'id').replace(/^S-/, '');
    const rawWing = optionalString(item, 'wing');
    let resolvedWing = rawWing;
    if (!resolvedWing) {
      const num = parseInt(seatId.replace(/\D/g, ''), 10);
      if (!Number.isNaN(num)) {
        resolvedWing = num <= 10 ? 'AC Hall A' : num <= 20 ? 'AC Hall B' : num <= 30 ? 'Silent Zone' : 'Girls Cabin';
      } else {
        resolvedWing = seatId.startsWith('A') ? 'AC Hall A' : seatId.startsWith('B') ? 'AC Hall B' : seatId.startsWith('C') ? 'Silent Zone' : 'Girls Cabin';
      }
    }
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

const VALID_SHIFTS: readonly ShiftType[] = ['Morning', 'Afternoon', 'Evening', 'Night', 'Full Day'];
function normalizeCandidateShift(raw?: string): ShiftType {
  if (!raw) return 'Morning';
  const match = VALID_SHIFTS.find((s) => raw.toLowerCase().includes(s.toLowerCase()));
  return match ?? 'Morning';
}

export async function fetchManagerSeatMatrixCandidates(): Promise<RegisteredStudentCandidate[]> {
  const raw = await fetchValidatedRecords(MANAGER_SEATS_MATRIX_API.CANDIDATES);
  return raw.map((item) => ({
    id: requiredString(item, 'id'),
    name: requiredString(item, 'name'),
    smartId: optionalString(item, 'smartId') ?? optionalString(item, 'id') ?? '',
    phone: optionalString(item, 'phone') ?? '',
    preferredShift: normalizeCandidateShift(optionalString(item, 'preferredShift')),
    exam: optionalString(item, 'exam') ?? 'General Studies',
    gender: optionalString(item, 'gender') === 'Female' ? 'Female' : 'Male',
    photoUrl: optionalString(item, 'photoUrl'),
  }));
}
