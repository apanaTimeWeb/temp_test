// RESPONSIBILITY: Pure domain model for member complaints.
// FLOW: AdminCommunicationComplaintCreateDto | AdminCommunicationComplaintsCommandController | AdminCommunicationComplaintsQueryController | AdminCommunicationComplaintsRepository | +2 more -> admin-communication-complaints.domain.ts

export type AdminComplaintStatusType = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
export type AdminComplaintPriorityType = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface AdminCommunicationComplaintDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly branchName: string | null;
  readonly memberId: string | null;
  readonly anonymous: boolean;
  readonly subject: string;
  readonly description: string;
  readonly status: AdminComplaintStatusType;
  readonly priority: AdminComplaintPriorityType;
  readonly category: string | null;
  readonly isEscalatedToHq: boolean;
  readonly seatNumber: string | null;
  readonly studentName?: string | null;
  readonly studentPhone: string | null;
  readonly resolvedBy: string | null;
  readonly resolvedDate: string | null;
  readonly resolvedNote: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}
