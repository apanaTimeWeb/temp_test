// RESPONSIBILITY: Domain contracts for manager seat gap revenue report.
// FLOW: ManagerAccountingSeatGapReportQueryController | ManagerAccountingSeatGapReportRepository | ManagerAccountingSeatGapReportService -> manager-accounting-seat-gap-report.domain.ts

export interface ManagerSeatGapReportRowDomain {
  shiftId: string;
  shiftName: string;
  branchId: string;
  timing: string;
  totalCapacity: number;
  occupiedSeats: number;
  vacantSeats: number;
  overbookedCount?: number;
  unassignedBranchSeats?: number;
  occupancyPct: number;
  monthlyRateMinor: number;
  actualRevenueMinor: number;
  potentialRevenueMinor: number;
  revenueGapMinor: number;
  currency: string;
  status?: 'vacant' | 'maintenance';
}
