// RESPONSIBILITY: Domain TypeScript types for manager communication complaints.

export type ManagerCommunicationComplaintsComplaintStatus = 'Open' | 'In-Progress' | 'Resolved';

export type ManagerCommunicationComplaintsComplaint = {
  id: string;
  title: string;
  student: string | null;
  phone?: string | null;
  seatTag?: string | null;
  priority?: 'Normal' | 'Urgent' | null;
  category?: string | null;
  anonymous?: boolean;
  isEscalatedToHq?: boolean;
  revision?: number;
  description: string;
  status: ManagerCommunicationComplaintsComplaintStatus;
  date: string;
  resolvedBy: string | null;
  resolvedDate: string | null;
  resolvedNote: string | null;
};

export interface ManagerCommunicationComplaintsTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
  timezone?: string | null;
}

export interface ManagerCommunicationComplaintsKeyFilters {
  status?: string;
  category?: string;
  search?: string;
}

export interface ManagerCommunicationComplaintsKpis {
  totalCount: number;
  openCount: number;
  inProgressCount: number;
  resolvedCount: number;
  escalatedCount: number;
  urgentOpenCount: number;
}

export interface CreateManagerComplaintPayload {
  branchId?: string;
  memberId?: string;
  studentName?: string;
  subject: string;
  description: string;
  category?: string;
  priority?: string;
  seatNumber?: string;
  studentPhone?: string;
  anonymous?: boolean;
}

export interface ResolveManagerComplaintPayload {
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  resolvedNote?: string;
  escalateToHq?: boolean;
  expectedRevision?: number;
  notifyStudent?: boolean;
}

export interface ComplaintMemberOption {
  id: string;
  memberUuid?: string;
  name: string;
  seat?: string;
  shift?: string;
  status: string;
  phone?: string;
}

export type ManagerCommunicationComplaintsErrorKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'CREATE_FAILED'
  | 'UPDATE_FAILED'
  | 'MEMBERS_LOAD_FAILED'
  | 'LOAD_FAILED';
