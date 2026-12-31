// RESPONSIBILITY: Domain contracts for manager seats matrix matching ManagerSeatsMatrixTypes.
// FLOW: ManagerSeatsMatrixCommandController | ManagerSeatsMatrixQueryController | ManagerSeatsMatrixRepository | ManagerSeatsMatrixRepositoryBase | +1 more -> manager-seats-matrix.domain.ts

export type ManagerSeatMatrixStatus = 'free' | 'occupied' | 'expiring' | 'reserved' | 'maintenance' | 'broken';
export type ManagerAllocationStatus = 'Active' | 'Expired' | 'Suspended';

export interface ManagerSeatShiftAllocationDomain {
  student: string;
  studentName?: string;
  smartId?: string;
  studentGender?: 'Male' | 'Female';
  expiry?: string;
  status?: ManagerSeatMatrixStatus;
}

export interface ManagerSeatMatrixItemDomain {
  uuid: string;
  id: string;
  status: ManagerSeatMatrixStatus;
  student?: string;
  studentName?: string;
  studentGender?: 'Male' | 'Female';
  smartId?: string;
  shift?: string;
  expiry?: string;
  wing?: string;
  socketAvailable?: boolean;
  maintenanceNote?: string;
  shiftAllocations?: Record<string, ManagerSeatShiftAllocationDomain>;
}

export interface ManagerSeatsAllocationRowDomain {
  id: string;
  studentName: string;
  smartId: string;
  seatNo: string;
  shift: string;
  customSlots: string;
  lockerNo: string;
  validFrom: string;
  validTill: string;
  daysLeft: number;
  status: ManagerAllocationStatus;
}
