// RESPONSIBILITY: Pure helper deriving deduplicated distinct seat occupants and their assigned shifts for Manager Seat Matrix.
import type { SeatData } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';

export interface DistinctSeatOccupant {
  key: string;
  student: string;
  smartId?: string;
  studentGender?: 'Male' | 'Female';
  expiry?: string;
  status?: SeatData['status'];
  shifts: string[];
}

/** Returns true when a shift label represents Full Day coverage. */
export function isFullDayShiftName(name: string): boolean {
  return /\bfull[\s_-]*day\b/i.test(name.trim());
}

/** Deduplicates seat.shiftAllocations by distinct student (smartId or normalized name) while preserving each student's shifts. */
export function getDistinctSeatOccupants(seat: SeatData): DistinctSeatOccupant[] {
  const entries = Object.entries(seat.shiftAllocations ?? {});
  if (entries.length === 0) {
    if (!seat.student?.trim()) return [];
    const fallbackShifts = (seat.shift ?? '')
      .split('+')
      .map((p) => p.trim())
      .filter(Boolean);
    return [{
      key: (seat.smartId ?? seat.student).trim().toLowerCase(),
      student: seat.student.trim(),
      smartId: seat.smartId,
      studentGender: seat.studentGender,
      expiry: seat.expiry,
      status: seat.status,
      shifts: fallbackShifts,
    }];
  }

  const byStudent = new Map<string, DistinctSeatOccupant>();
  for (const [shiftName, alloc] of entries) {
    if (!alloc) continue;
    const cleanName = alloc.student?.trim();
    if (!cleanName) continue;
    const studentKey = (alloc.smartId?.trim() || cleanName).toLowerCase();
    const existing = byStudent.get(studentKey);
    const trimmedShift = shiftName.trim();
    if (existing) {
      if (trimmedShift && !existing.shifts.includes(trimmedShift)) existing.shifts.push(trimmedShift);
      if (!existing.expiry && alloc.expiry) existing.expiry = alloc.expiry;
      if (!existing.studentGender && alloc.studentGender) existing.studentGender = alloc.studentGender;
    } else {
      byStudent.set(studentKey, {
        key: studentKey,
        student: cleanName,
        smartId: alloc.smartId,
        studentGender: alloc.studentGender,
        expiry: alloc.expiry,
        status: alloc.status ?? seat.status,
        shifts: trimmedShift ? [trimmedShift] : [],
      });
    }
  }
  return Array.from(byStudent.values());
}

/** Matches a seat against a search query across ALL occupants, smart IDs, and shift names. */
export function seatMatchesSearchQuery(seat: SeatData, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  if (seat.id.toLowerCase().includes(q) || `s-${seat.id}`.toLowerCase().includes(q)) return true;
  if (seat.student?.toLowerCase().includes(q) || seat.smartId?.toLowerCase().includes(q)) return true;
  if (seat.shift?.toLowerCase().includes(q)) return true;
  return getDistinctSeatOccupants(seat).some(
    (occ) =>
      occ.student.toLowerCase().includes(q) ||
      Boolean(occ.smartId?.toLowerCase().includes(q)) ||
      occ.shifts.some((sh) => sh.toLowerCase().includes(q)),
  );
}

/** Finds the exact occupant entry for a shift name, preferring exact match before Full Day fallback. */
export function findShiftAllocationForShift(seat: SeatData, shiftName: string) {
  const normalized = shiftName.trim().toLowerCase();
  const entries = Object.entries(seat.shiftAllocations ?? {});
  const exact = entries.find(([k]) => k.trim().toLowerCase() === normalized);
  if (exact) return exact;
  return entries.find(([k]) => isFullDayShiftName(k));
}
