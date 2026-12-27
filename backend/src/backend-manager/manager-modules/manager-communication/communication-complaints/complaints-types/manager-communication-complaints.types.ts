// RESPONSIBILITY: Internal TypeScript contracts for manager communication complaints.
// FLOW: controllers -> service -> repositories -> mapper

import type { ManagerCommunicationComplaintDomain } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-domain/manager-communication-complaints.domain.js';
import type { ManagerComplaintStatusInput } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';

export interface ManagerComplaintActorContext {
  readonly actorId?: string;
  readonly branchId?: string;
  readonly roles?: readonly string[];
  readonly actorRole?: string;
}

export interface ManagerComplaintListFilters {
  readonly branchId?: string;
  readonly status?: ManagerComplaintStatusInput;
  readonly category?: string;
  readonly search?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ManagerComplaintKpisResult {
  readonly totalCount: number;
  readonly openCount: number;
  readonly inProgressCount: number;
  readonly resolvedCount: number;
  readonly escalatedCount: number;
  readonly urgentOpenCount: number;
}

export interface ManagerComplaintListResult {
  readonly items: ManagerCommunicationComplaintDomain[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

export interface ManagerComplaintMemberOption {
  readonly id: string;
  readonly memberCode: string;
  readonly name: string;
  readonly phone: string | null;
  readonly seatCode: string | null;
  readonly shiftName: string | null;
  readonly status: string;
}

export interface ManagerComplaintResolveOutcome {
  readonly complaint: ManagerCommunicationComplaintDomain;
  readonly previousStatus: string;
  readonly previousIsEscalatedToHq?: boolean;
  readonly previousResolvedBy?: string | null;
  readonly previousResolvedDate?: string | null;
  readonly previousResolvedNote?: string | null;
  readonly internalStudentPhone?: string | null;
  readonly internalStudentName?: string | null;
  readonly internalMemberId?: string | null;
}
