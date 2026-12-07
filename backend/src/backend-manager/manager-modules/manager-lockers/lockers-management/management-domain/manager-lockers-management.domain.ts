// RESPONSIBILITY: Domain contracts for manager lockers management matching LockerData.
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
}
