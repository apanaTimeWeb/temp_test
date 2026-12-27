/** Module-local component props and UI/state types for manager accounts_seat_gap_report. */
import type {
  ManagerSeatGapStatus,
  ManagerSeatGapTimeHorizon,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/constants/ManagerAccountsSeatGapReportConstants';
import type { ManagerAccountsSeatGapReportSearchParams } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportMainTypes';
import type { ReactNode } from 'react';

export type { ManagerSeatGapStatus, ManagerSeatGapTimeHorizon };

export type GapSortField = 'seatNo' | 'shift' | 'floor' | 'lastOccupied' | 'gapDays' | 'revenueLoss' | 'status';

export interface ManagerSeatGapQueryParams {
  page?: number;
  limit?: number;
  branchId?: string;
}

export type ManagerAccountsSeatGapReportEmptyStateProps = {
  children: ReactNode;
  className?: string;
  testId?: string;
};

export type ManagerAccountsSeatGapReportPageProps = {
  searchParams?: Promise<ManagerAccountsSeatGapReportSearchParams>;
};

export type ManagerAccountsSeatGapReportCategoryTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'purple';

export type GapRow = {
  id?: string;
  seatNo: string;
  shift: string;
  floor: string;
  lastOccupied: string;
  gapDays: number;
  vacantSeats?: number;
  occupiedSeats?: number;
  totalCapacity?: number;
  occupancyPct?: number;
  overbookedCount?: number;
  unassignedBranchSeats?: number;
  currency?: string;
  revenueLoss: number;
  status: ManagerSeatGapStatus;
};

export interface MatchingLead {
  id: string;
  name: string;
  phone: string;
  inquiryDate: string;
  preferredShift: string;
  preferredFloor: string;
  budget: string;
  intent: 'Hot' | 'Warm' | 'Trial';
}
