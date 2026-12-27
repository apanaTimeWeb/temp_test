// RESPONSIBILITY: Domain contracts for manager seat allocation history matching ManagerSeatsHistoryRow.
// FLOW: ManagerSeatsHistoryQueryController | ManagerSeatsHistoryRepository | ManagerSeatsHistoryService -> manager-seats-history.domain.ts

export interface ManagerSeatsHistoryRowDomain {
  id: string;
  seatNo: string;
  studentName: string;
  smartId: string;
  shift: string;
  occupiedFrom: string;
  occupiedTill: string;
  duration: string;
  durationDays?: number | null;
  reason: string;
  status: string;
  isInverted?: boolean;
  isDeleted?: boolean;
  isTransferred?: boolean;
}
