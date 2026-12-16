import type { ReactNode } from 'react';

export type AdminShiftsManagementScenario = 'ACTIVE' | 'EMPTY' | 'SERVER_500' | 'TIMEOUT' | 'UNAUTHORIZED';

export interface AdminShiftsShift {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  occupancy: number;
  capacity: number;
  active: boolean;
  branchName?: string;
  branchId?: string;
  monthlyPrice?: number;
  currency?: string;
}

export interface AdminShiftsManagementHarnessProps {
  children: ReactNode;
  scenario?: AdminShiftsManagementScenario;
}

export interface ShiftPriceConfig {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  monthlyPrice: number;
  hours: string;
  badge: string;
}

export interface DurationTierConfig {
  id: string;
  name: string;
  months: number;
  discountPercent: number;
}

export interface LibraryPricingConfig {
  shifts: ShiftPriceConfig[];
  durationTiers: DurationTierConfig[];
  lockerMonthlyFee: number;
  reservedSeatMonthlyFee: number;
  multiShiftDiscountPercent: number;
  defaultRegistrationFee: number;
  defaultSecurityDeposit: number;
}
