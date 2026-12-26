import type { SeatData, ShiftType } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';

export function matchesSeatShift(seat: SeatData, shiftTab: string): boolean {
  const target = shiftTab.trim().toLowerCase();
  if (!target || target === 'all') return true;
  if (seat.shiftAllocations) {
    const hasKey = Object.keys(seat.shiftAllocations).some((k) => k.trim().toLowerCase() === target);
    if (hasKey) return true;
  }
  const seatShift = (seat.shift ?? '').trim().toLowerCase();
  if (!seatShift) return false;
  return seatShift === target || seatShift === 'full day' || seatShift.includes(target);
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
