export type SeatStatus = 'free' | 'occupied' | 'expiring' | 'reserved' | 'maintenance' | 'broken' | 'unknown';
export type ShiftType = string;
export type LockerCellStatus = 'free' | 'occupied' | 'maintenance' | 'unknown';
export type AllocationStatus = 'Active' | 'Expired' | 'Suspended' | 'unknown';
export type SeatHistoryReason = 'Admission' | 'Shift Change' | 'Seat Change' | 'unknown' | (string & {});

export interface SeatMatrixBranchShift {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  capacity: number;
  capacityIsAuto?: boolean;
  active: boolean;
}

export interface SeatMatrixHistoryEntry {
  id: string;
  studentName: string;
  smartId: string;
  shiftName: string;
  occupiedFrom: string;
  occupiedTill: string | null;
  durationDays: number;
  reason: string;
  status: string;
}

export interface ShiftAllocationInfo {
  student: string;
  smartId?: string;
  studentGender?: 'Male' | 'Female';
  expiry?: string;
  status?: SeatStatus;
}

export interface SeatData {
  uuid?: string;
  id: string;
  status: SeatStatus;
  student?: string;
  studentGender?: 'Male' | 'Female';
  smartId?: string;
  memberId?: string;
  shift?: string;
  shiftId?: string;
  expiry?: string;
  wing?: string;
  socketAvailable?: boolean;
  maintenanceNote?: string;
  shiftAllocations?: Partial<Record<ShiftType, ShiftAllocationInfo>>;
}
export interface LockerData { uuid?: string; id: string; status: LockerCellStatus; student?: string; smartId?: string; location?: string; }
export interface ManagerSeatsMatrixAllocationRow { id: string; studentName: string; smartId: string; seatNo: string; shift: string; customSlots: string; lockerNo: string; validFrom: string; validTill: string; daysLeft: number; status: AllocationStatus; }
export interface RegisteredStudentCandidate {
  id: string;
  name: string;
  smartId: string;
  phone: string;
  preferredShift: ShiftType;
  exam: string;
  gender?: 'Male' | 'Female';
  photoUrl?: string;
}
export interface ManagerSeatsMatrixSeatHistoryRow { seatNo: string; studentName: string; smartId: string; shift: string; occupiedFrom: string; occupiedTill: string; duration: string; reason: SeatHistoryReason; }
