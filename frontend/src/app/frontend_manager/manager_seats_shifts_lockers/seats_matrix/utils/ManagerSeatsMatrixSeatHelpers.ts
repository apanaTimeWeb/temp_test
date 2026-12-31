import type { SeatData, ShiftAllocationInfo, ShiftType } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { normalizeManagerSeatMatrixStatus } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixMatrixStatus';
import { z } from 'zod';

const shiftAllocationEntrySchema = z.object({
  student: z.string().trim().min(1).optional(), studentName: z.string().trim().min(1).optional(),
  smartId: z.string().trim().min(1).optional(), studentGender: z.string().optional(), gender: z.string().optional(),
  expiry: z.string().trim().min(1).optional(), expiryDate: z.string().trim().min(1).optional(), status: z.string().optional(),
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
  // Every active physical seat stays visible on a shift tab so seats booked ONLY in another shift show as vacant for the selected shift.
  return true;
}

/** Returns true ONLY when the given seat is occupied in the exact requested shift (or Full Day). */
export function isSeatBookedForShift(seat: SeatData, shiftName: string): boolean {
  const target = shiftName.trim().toLowerCase();
  if (!target) return false;
  const isOccupied = seat.status === 'occupied' || seat.status === 'expiring';
  if (!isOccupied) return false;
  const allocEntries = Object.entries(seat.shiftAllocations ?? {});
  if (allocEntries.length > 0) {
    return allocEntries.some(([k]) => {
      const lk = k.trim().toLowerCase();
      return lk === target || /\bfull[\s_-]*day\b/i.test(lk);
    });
  }
  const tokens = (seat.shift ?? '')
    .split('+')
    .map((p) => p.replace(/\(.*\)/, '').trim().toLowerCase())
    .filter(Boolean);
  return tokens.some((t) => t === target || /\bfull[\s_-]*day\b/i.test(t));
}

export function mapSeatForShiftTab(seat: SeatData, activeTab: string): SeatData {
  if (seat.status === 'maintenance' || seat.status === 'broken' || seat.status === 'reserved' || seat.status === 'unknown') {
    return seat;
  }
  const target = activeTab.trim().toLowerCase();
  const isFullDayToken = (val: string) => /\bfull[\s_-]*day\b/i.test(val.trim());
  const entries = Object.entries(seat.shiftAllocations ?? {});
  const allocEntry = entries.find(([k]) => {
    const lk = k.trim().toLowerCase();
    return lk === target || isFullDayToken(lk) || isFullDayToken(target);
  });
  const shiftAlloc = allocEntry?.[1];
  if (shiftAlloc && allocEntry) {
    return {
      ...seat,
      status: shiftAlloc.status || 'occupied',
      student: shiftAlloc.student,
      smartId: shiftAlloc.smartId,
      studentGender: shiftAlloc.studentGender,
      expiry: shiftAlloc.expiry,
      shift: allocEntry[0],
    };
  }
  const seatShiftTokens = (seat.shift ?? '').split('+').map((part) => part.replace(/\(.*\)/, '').trim().toLowerCase()).filter(Boolean);
  if (seat.status !== 'free' && seatShiftTokens.length > 0 && seatShiftTokens.some((tok) => tok === target || isFullDayToken(tok) || isFullDayToken(target))) {
    return seat;
  }
  // Vacant for the selected shift even if occupied in a different shift!
  return {
    ...seat,
    status: 'free',
    student: undefined,
    smartId: undefined,
    studentGender: undefined,
    expiry: undefined,
    shift: activeTab,
  };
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
