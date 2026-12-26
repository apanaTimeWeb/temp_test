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
  reason: string;
  status: string;
  isDeleted?: boolean;
  isTransferred?: boolean;
}
