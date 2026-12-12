import type { SeatData, ShiftType } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';

export function mapSeatForShiftTab(seat: SeatData, activeTab: string): SeatData {
  if (seat.status === 'maintenance' || seat.status === 'unknown') {
    return seat;
  }
  const shiftAlloc = seat.shiftAllocations?.[activeTab as ShiftType];
  if (shiftAlloc) {
    return {
      ...seat,
      status: shiftAlloc.status || 'occupied',
      student: shiftAlloc.student,
      smartId: shiftAlloc.smartId,
      studentGender: shiftAlloc.studentGender,
      expiry: shiftAlloc.expiry,
      shift: activeTab,
    };
  }
  const isAllocatedInThisShift =
    seat.shift === activeTab ||
    seat.shift === 'Full Day' ||
    Boolean(seat.shift && seat.shift.includes(activeTab));

  if (isAllocatedInThisShift) {
    return { ...seat, shift: activeTab };
  }
  return {
    ...seat,
    status: 'free' as const,
    student: undefined,
    smartId: undefined,
    studentGender: undefined,
    expiry: undefined,
    shift: activeTab,
  };
}

export function buildSwappedSeatOverride(donor: SeatData): Partial<SeatData> {
  return {
    student: donor.student || undefined,
    smartId: donor.smartId || undefined,
    studentGender: donor.studentGender || undefined,
    shift: donor.shift || undefined,
    expiry: donor.expiry || undefined,
    status: donor.student ? donor.status : ('free' as const),
    shiftAllocations: donor.shiftAllocations,
  };
}
