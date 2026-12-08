// RESPONSIBILITY: Domain contracts for manager member complaints.
export interface ManagerCommunicationComplaintDomain {
  id: string;
  branchId: string;
  memberId: string | null;
  studentName: string | null;
  smartId: string | null;
  anonymous: boolean;
  subject: string;
  description: string;
  status: string;
  priority: string;
  category: string;
  isEscalatedToHq: boolean;
  seatNumber: string | null;
  studentPhone: string | null;
  resolvedBy: string | null;
  resolvedDate: string | null;
  resolvedNote: string | null;
  createdAt: string;
}
