import type { ReactNode } from 'react';

export type AdminSeatsMatrixScenario = 'ACTIVE' | 'EMPTY' | 'SERVER_500' | 'TIMEOUT' | 'UNAUTHORIZED';

export type AdminSeatMatrixSeatMatrixStatus = 'free' | 'occupied' | 'expiring' | 'expired' | 'maintenance' | 'unknown';
export interface AdminSeatMatrixSeatMatrixViewModel {
  id: string;
  uuid?: string;
  status: AdminSeatMatrixSeatMatrixStatus;
  hardwareStatus?: string;
  zoneLabel?: string;
  student?: string;
  smartId?: string;
  phone?: string;
  shift?: string;
  plan?: string;
  locker?: string;
  validFrom?: string;
  expiry?: string;
  branchId?: string;
  branchName?: string;
  shiftAllocations?: Record<string, {
    studentName?: string | null;
    memberCode?: string | null;
    phone?: string | null;
    shiftId?: string | null;
    shiftName?: string | null;
    planName?: string | null;
    lockerCode?: string | null;
    validFrom?: string | null;
    expiryDate?: string | null;
    occupancyStatus?: 'occupied' | 'expiring' | 'expired';
  }>;
}

export interface AdminSeatsMatrixHarnessProps {
  children: ReactNode;
  scenario?: AdminSeatsMatrixScenario;
}
