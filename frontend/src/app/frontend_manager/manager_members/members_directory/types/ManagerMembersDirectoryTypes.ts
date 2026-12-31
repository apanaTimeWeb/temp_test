export interface ManagerMembersDirectoryLeaveDetails {
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  notes?: string;
  approvedAt?: string;
  extendExpiry?: boolean;
  releaseSeatBuffer?: boolean;
}

export interface ManagerMembersDirectoryRecord {
  id: string;
  smartId?: string;
  name: string;
  phone: string;
  email: string;
  type: string;
  status: 'Active' | 'Expired' | 'Suspended' | 'Blocked' | 'On Leave' | 'Pending';
  joinDate: string;
  expiryDate: string;
  seat?: string;
  shift?: string;
  floor?: string;
  locker?: string;
  securityDeposit?: number;
  securityDepositMinor?: number;
  feeStatus?: string;
  dueFeeMinor?: number;
  address?: string;
  dob?: string;
  gender?: string;
  department?: string;
  college?: string;
  preparationFor?: string;
  paymentMode?: string;
  remarks?: string;
  guardian?: string;
  emergencyContact?: string;
  referralPoints?: number;
  referredBy?: string;
  photoUrl?: string | null;
  isFrozen?: boolean;
  leaveDetails?: ManagerMembersDirectoryLeaveDetails;
  documents?: {
    id: string;
    type: string;
    number?: string;
    status: 'Verified' | 'Pending' | 'Rejected';
    fileName: string;
    uploadDate: string;
  }[];
}

export type ManagerMembersDirectoryDocumentRecord = NonNullable<ManagerMembersDirectoryRecord['documents']>[number];

export type ManagerMembersDirectoryStatusLabelKey =
  | 'member_status_active'
  | 'member_status_expired'
  | 'member_status_suspended'
  | 'member_status_blocked'
  | 'member_status_on_leave'
  | 'member_status_pending';

export interface ManagerMembersDirectoryKpiSectionProps {
  totalMembers: number;
  activeMembers: number;
  expiredMembers: number;
  suspendedMembers: number;
  activeTab?: string;
  onSelectTab?: (tab: ManagerMembersDirectoryTab) => void;
  timeHorizonLabel?: string;
  subKpisLoadedPageOnly?: boolean;
}

export type ManagerMembersDirectoryTab = 'All Members' | 'Active Members' | 'Expired Members' | 'Suspended Members' | 'Add Member' | 'Member Profile' | 'Membership Renewal';

export interface ManagerMembersDirectoryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export interface ManagerMembersDirectoryQueryParams {
  search?: string;
  status?: string;
  plan?: string;
  shift?: string;
  gender?: string;
  expiringWithinDays?: number;
  joinDateFrom?: string;
  joinDateTo?: string;
  page?: number;
  limit?: number;
}

export type ManagerMembersDirectoryBackendStatus =
  | 'ACTIVE'
  | 'EXPIRED'
  | 'SUSPENDED'
  | 'BLOCKED'
  | 'PENDING'
  | 'ON_LEAVE';

export interface ManagerMembersDirectoryStatusOptions {
  expiryDate?: string;
  releaseSeat?: boolean;
}

export interface ManagerMembersDirectoryProfileUpdatePayload {
  name: string;
  phone: string;
  email: string;
  address?: string;
  dob?: string;
  gender?: string;
  department?: string;
  college?: string;
  preparationFor?: string;
  guardian?: string;
  emergencyContact?: string;
  remarks?: string;
  type?: string;
  expiryDate?: string;
  shift?: string;
  floor?: string;
  seat?: string;
  locker?: string;
  clearSeat?: boolean;
  clearLocker?: boolean;
  status?: ManagerMembersDirectoryBackendStatus;
}

export interface ManagerMembersDirectoryGraduatePayload {
  leftDate: string;
  duration: string;
  exam: string;
  currentStatus: string;
  designation?: string;
  testimonial?: string;
  releaseSeat?: boolean;
  depositSettlementStatus?: string;
  depositAmountMinor?: number;
}

export interface ManagerMembersDirectoryExportCsvResult {
  filename: string;
  csv: string;
  count: number;
  truncated?: boolean;
}
