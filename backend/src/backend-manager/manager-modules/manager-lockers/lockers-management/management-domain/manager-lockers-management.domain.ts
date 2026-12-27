// RESPONSIBILITY: Domain contracts for manager lockers management matching LockerData.
// FLOW: ManagerLockersManagementCommandController | ManagerLockersManagementQueryController | ManagerLockersManagementRepository | ManagerLockersManagementRepositoryBase | +1 more -> manager-lockers-management.domain.ts

export type ManagerLockerCellStatus = 'free' | 'occupied' | 'maintenance';

export interface ManagerLockerItemDomain {
  uuid: string;
  id: string;
  status: ManagerLockerCellStatus;
  student?: string;
  smartId?: string;
  location?: string;
  keyNumber?: string;
  allottedDate?: string;
  expiryDate?: string;
  lostKeyReported: boolean;
  lostKeyFineMinor: number;
  heldDepositMinor?: number;
}
