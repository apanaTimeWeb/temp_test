import type { ReactNode } from 'react';

export type AdminAccountsSeatGapReportScenario = 'ACTIVE' | 'EMPTY' | 'SERVER_500' | 'TIMEOUT' | 'UNAUTHORIZED';

export type AdminAccountingSeatGapRowStatus = 'vacant' | 'maintenance';

export interface AdminAccountingSeatGapRow {
  seatId?: string;
  seatNo: string;
  shift: string;
  floor: string;
  lastOccupied: string;
  gapDays: number;
  estimatedDailyRateMinor?: number;
  revenueLoss: number;
  currency?: string;
  status: AdminAccountingSeatGapRowStatus;
  branchId?: string;
  branch?: string;
}

export interface AdminAccountingSeatGapReportResult {
  rows: AdminAccountingSeatGapRow[];
  totalMatchingSeats: number;
  isTruncated: boolean;
  currency: string;
}

export interface AdminAccountsSeatGapReportHarnessProps {
  children: ReactNode;
  scenario?: AdminAccountsSeatGapReportScenario;
}
