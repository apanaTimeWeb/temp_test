export interface AdminShiftsBookedBlock {
  startH: number;
  endH: number;
  label: string;
}

export interface AdminShiftsGapBlock {
  startH: number;
  endH: number;
  seats: number;
  revLoss: number;
}

export type ShiftGapRecommendationTier = 'HIGH_IDLE' | 'MODERATE_IDLE' | 'HEALTHY';

export interface AdminShiftsShiftGapFixture {
  id: string;
  branchId?: string;
  branchName?: string;
  name: string;
  startTime?: string;
  endTime?: string;
  currency?: string;
  occupied: number;
  capacity: number;
  booked: AdminShiftsBookedBlock[];
  gaps: AdminShiftsGapBlock[];
}

export interface ShiftGapAuditRecord {
  id: string;
  branchId?: string;
  branchName: string;
  shiftName: string;
  timings: string;
  totalSeats: number;
  assignedSeats: number;
  gapSeats: number;
  gapPercent: number;
  dailyGapLoss: number;
  monthlyLeakage: number;
  currency?: string;
  recommendationTier?: ShiftGapRecommendationTier;
  recommendation: string;
}

