// RESPONSIBILITY: Pure helper deriving deduplicated distinct seat occupants and their assigned shifts for Admin Seat Matrix.
import type { AdminSeatMatrixSeatMatrixViewModel } from '@/app/frontend_admin/admin_seats/seats_matrix/types/AdminSeatsMatrixTypes';

export interface AdminDistinctSeatOccupant {
  key: string;
  student: string;
  smartId?: string;
  phone?: string;
  plan?: string;
  locker?: string;
  validFrom?: string;
  expiry?: string;
  status: 'occupied' | 'expiring' | 'expired';
  shifts: string[];
}

/** Returns true when a shift label represents Full Day coverage. */
export function isAdminFullDayShiftName(name: string): boolean {
  return /\bfull[\s_-]*day\b/i.test(name.trim());
}

/** Deduplicates seat.shiftAllocations by distinct student (smartId or normalized name) while preserving each student's shifts. */
export function getAdminSeatOccupants(seat: AdminSeatMatrixSeatMatrixViewModel): AdminDistinctSeatOccupant[] {
  const entries = Object.entries(seat.shiftAllocations ?? {});
  if (entries.length === 0) {
    if (!seat.student?.trim()) return [];
    const fallbackShifts = (seat.shift ?? '')
      .split('+')
      .map((p) => p.trim())
      .filter(Boolean);
    const fallbackStatus =
      seat.status === 'expired' || seat.status === 'expiring' ? seat.status : 'occupied';
    return [{
      key: (seat.smartId ?? seat.student).trim().toLowerCase(),
      student: seat.student.trim(),
      smartId: seat.smartId,
      phone: seat.phone,
      plan: seat.plan,
      locker: seat.locker,
      validFrom: seat.validFrom,
      expiry: seat.expiry,
      status: fallbackStatus,
      shifts: fallbackShifts,
    }];
  }

  const byStudent = new Map<string, AdminDistinctSeatOccupant>();
  for (const [shiftKey, alloc] of entries) {
    const cleanName = alloc.studentName?.trim();
    if (!cleanName) continue;
    const studentKey = (alloc.memberCode?.trim() || cleanName).toLowerCase();
    const shiftName = (alloc.shiftName?.trim() || shiftKey.trim());
    const existing = byStudent.get(studentKey);
    if (existing) {
      if (shiftName && !existing.shifts.includes(shiftName)) existing.shifts.push(shiftName);
      if (!existing.phone && alloc.phone) existing.phone = alloc.phone;
      if (!existing.plan && alloc.planName) existing.plan = alloc.planName;
      if (!existing.locker && alloc.lockerCode) existing.locker = alloc.lockerCode;
      if (!existing.expiry && alloc.expiryDate) existing.expiry = alloc.expiryDate;
    } else {
      byStudent.set(studentKey, {
        key: studentKey,
        student: cleanName,
        smartId: alloc.memberCode ?? undefined,
        phone: alloc.phone ?? undefined,
        plan: alloc.planName ?? undefined,
        locker: alloc.lockerCode ?? undefined,
        validFrom: alloc.validFrom ?? undefined,
        expiry: alloc.expiryDate ?? undefined,
        status: alloc.occupancyStatus ?? 'occupied',
        shifts: shiftName ? [shiftName] : [],
      });
    }
  }
  return Array.from(byStudent.values());
}

/** Matches an Admin seat against a search query across ALL occupants, smart IDs, phones, plans, and shifts. */
export function adminSeatMatchesSearchQuery(seat: AdminSeatMatrixSeatMatrixViewModel, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  if (
    seat.id.toLowerCase().includes(q) ||
    `s-${seat.id}`.toLowerCase().includes(q) ||
    Boolean(seat.student?.toLowerCase().includes(q)) ||
    Boolean(seat.smartId?.toLowerCase().includes(q)) ||
    Boolean(seat.phone?.toLowerCase().includes(q)) ||
    Boolean(seat.plan?.toLowerCase().includes(q)) ||
    Boolean(seat.shift?.toLowerCase().includes(q))
  ) {
    return true;
  }
  return getAdminSeatOccupants(seat).some(
    (occ) =>
      occ.student.toLowerCase().includes(q) ||
      Boolean(occ.smartId?.toLowerCase().includes(q)) ||
      Boolean(occ.phone?.toLowerCase().includes(q)) ||
      Boolean(occ.plan?.toLowerCase().includes(q)) ||
      occ.shifts.some((sh) => sh.toLowerCase().includes(q)),
  );
}

/** Finds the exact shift allocation entry, preferring exact shift match before Full Day fallback. */
export function findAdminShiftAllocation(seat: AdminSeatMatrixSeatMatrixViewModel, shiftName: string) {
  const target = shiftName.trim().toLowerCase();
  const entries = Object.entries(seat.shiftAllocations ?? {});
  const exact = entries.find(([k]) => k.trim().toLowerCase() === target);
  if (exact) return exact;
  return entries.find(([k]) => isAdminFullDayShiftName(k));
}
