import type { SeatData, ShiftAllocationInfo, ShiftType } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { normalizeManagerSeatMatrixStatus } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixMatrixStatus';
import { z } from 'zod';

const shiftAllocationEntrySchema = z.object({
  student: z.string().trim().min(1).optional(),
  studentName: z.string().trim().min(1).optional(),
  smartId: z.string().trim().min(1).optional(),
  studentGender: z.string().optional(),
  gender: z.string().optional(),
  expiry: z.string().trim().min(1).optional(),
  expiryDate: z.string().trim().min(1).optional(),
  status: z.string().optional(),
});

function normalizeShiftGender(raw: unknown): 'Male' | 'Female' | undefined {
  const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (value === 'female' || value === 'f') return 'Female';
  if (value === 'male' || value === 'm') return 'Male';
  return undefined;
}

export function parseManagerSeatShiftAllocations(raw: unknown): SeatData['shiftAllocations'] {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const parsedMap: Partial<Record<ShiftType, ShiftAllocationInfo>> = {};
  for (const [shiftName, entry] of Object.entries(raw as Record<string, unknown>)) {
    const key = shiftName.trim();
    if (!key) continue;
    const res = shiftAllocationEntrySchema.safeParse(entry);
    if (!res.success) continue;
    const student = res.data.student ?? res.data.studentName;
    if (!student) continue;
    const rawGender = res.data.studentGender ?? res.data.gender;
    const rawExpiry = res.data.expiry ?? res.data.expiryDate;
    parsedMap[key] = {
      student,
      smartId: res.data.smartId,
      studentGender: normalizeShiftGender(rawGender),
      expiry: rawExpiry,
      status: res.data.status ? normalizeManagerSeatMatrixStatus(res.data.status) : undefined,
    };
  }
  return Object.keys(parsedMap).length > 0 ? parsedMap : undefined;
}

export function matchesSeatShift(seat: SeatData, shiftTab: string): boolean {
  const target = shiftTab.trim().toLowerCase();
  if (!target || target === 'all') return true;
  if (seat.shiftAllocations) {
    const hasKey = Object.keys(seat.shiftAllocations).some((k) => k.trim().toLowerCase() === target);
    if (hasKey) return true;
  }
  const seatShift = (seat.shift ?? '').trim().toLowerCase();
  if (!seatShift) return seat.status === 'free';
  if (seatShift === 'full day' || seatShift.includes('full day')) return true;
  return seatShift === target || seatShift.includes(target) || target.includes(seatShift);
}

export function mapSeatForShiftTab(seat: SeatData, activeTab: string): SeatData {
  if (seat.status === 'maintenance' || seat.status === 'broken' || seat.status === 'reserved' || seat.status === 'unknown') {
    return seat;
  }
  const allocKey = Object.keys(seat.shiftAllocations ?? {}).find(
    (k) => k.trim().toLowerCase() === activeTab.trim().toLowerCase(),
  );
  const shiftAlloc = allocKey ? seat.shiftAllocations?.[allocKey as ShiftType] : undefined;
  if (shiftAlloc) {
    return {
      ...seat,
      status: shiftAlloc.status || 'occupied',
      student: shiftAlloc.student,
      smartId: shiftAlloc.smartId,
      studentGender: shiftAlloc.studentGender,
      expiry: shiftAlloc.expiry,
      shift: allocKey,
    };
  }
  return seat;
}

export function buildSwappedSeatOverride(donor: SeatData): Partial<SeatData> {
  const occupiedLike = donor.status === 'occupied' || donor.status === 'expiring';
  return {
    student: donor.student || undefined,
    smartId: donor.smartId || undefined,
    studentGender: donor.studentGender || undefined,
    shift: donor.shift || undefined,
    expiry: donor.expiry || undefined,
    status: occupiedLike || Boolean(donor.student) ? donor.status : ('free' as const),
    shiftAllocations: donor.shiftAllocations,
  };
}
