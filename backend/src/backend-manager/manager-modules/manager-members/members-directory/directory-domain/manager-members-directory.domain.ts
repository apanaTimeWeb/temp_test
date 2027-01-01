// RESPONSIBILITY: Domain contracts for manager members directory matching frontend_manager/manager_members/members_directory.
// FLOW: ManagerMembersDirectoryCommandController | ManagerMembersDirectoryQueryController | ManagerMembersDirectoryRepository | ManagerMembersDirectoryService -> manager-members-directory.domain.ts

export type ManagerMembersDirectoryUiStatus = 'Active' | 'Expired' | 'Suspended' | 'Blocked' | 'Pending' | 'On Leave';

export interface ManagerMembersDirectoryDocumentDomain {
  id: string;
  type: string;
  number?: string;
  status: 'Verified' | 'Pending' | 'Rejected';
  fileName: string;
  uploadDate: string;
}

export interface ManagerMembersDirectoryDomain {
  id: string;
  smartId: string;
  name: string;
  phone: string;
  email: string;
  type: string;
  status: ManagerMembersDirectoryUiStatus;
  joinDate: string;
  expiryDate: string;
  seat?: string;
  shift?: string;
  locker?: string;
  address?: string;
  dob?: string;
  gender?: string;
  department?: string;
  college?: string;
  preparationFor?: string;
  remarks?: string;
  floor?: string;
  guardian?: string;
  parentEmail?: string;
  emergencyContact?: string;
  securityDeposit?: number;
  securityDepositMinor?: number;
  feeStatus?: string;
  dueFeeMinor?: number;
  referralPoints: number;
  referredBy?: string;
  photoUrl?: string | null;
  documents: ManagerMembersDirectoryDocumentDomain[];
}
