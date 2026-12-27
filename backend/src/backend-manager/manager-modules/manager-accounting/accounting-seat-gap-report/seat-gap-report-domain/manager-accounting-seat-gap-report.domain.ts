// RESPONSIBILITY: Domain contracts for manager seat gap revenue report.
// FLOW: ManagerAccountingSeatGapReportQueryController | ManagerAccountingSeatGapReportRepository | ManagerAccountingSeatGapReportService -> manager-accounting-seat-gap-report.domain.ts

export interface ManagerSeatGapReportRowDomain {
  id: string;
  seatId: string;
  seatCode: string;
  seatNo: string;
  shiftId: string | null;
  shiftName: string;
  branchId: string;
  timing?: string;
  floor: string;
  floorLabel: string | null;
  lastOccupied: string;
  lastOccupiedDate: string;
  gapDays: number;
  monthlyRateMinor: number;
  revenueLossMinor: number;
  revenueGapMinor: number;
  currency: string;
  status: 'vacant' | 'maintenance';
}
