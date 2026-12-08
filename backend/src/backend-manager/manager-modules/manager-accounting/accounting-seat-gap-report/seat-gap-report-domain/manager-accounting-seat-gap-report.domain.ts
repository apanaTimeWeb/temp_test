// RESPONSIBILITY: Domain contracts for manager seat gap revenue report.
export interface ManagerSeatGapReportRowDomain {
  shiftId: string;
  shiftName: string;
  branchId: string;
  timing: string;
  totalCapacity: number;
  occupiedSeats: number;
  vacantSeats: number;
  occupancyPct: number;
  monthlyRateMinor: number;
  actualRevenueMinor: number;
  potentialRevenueMinor: number;
  revenueGapMinor: number;
  currency: string;
}
