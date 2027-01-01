import type { ReactNode } from 'react';

export const AdminSettingsBranchesScenarios = [
  'ACTIVE_RECORDS',
  'EMPTY_DATA',
  'SERVER_500_ERROR',
  'NETWORK_TIMEOUT',
  'UNAUTHORIZED_401',
  'FORBIDDEN_403',
  'NETWORK_ERROR',
  'INVALID_RESPONSE',
] as const;

export type AdminSettingsBranchesScenario = (typeof AdminSettingsBranchesScenarios)[number];
export type AdminBranchSortField = 'name' | 'manager' | 'code' | 'status';

export interface AdminSettingsBranchRecord {
  id: string;
  name: string;
  code: string;
  address: string;
  phone: string;
  email: string;
  manager: string;
  status: 'Active' | 'Inactive';
  timing?: string;
  totalCapacity?: number;
  activeSeatCount?: number;
  lockerCapacity?: number;
  activeLockerCount?: number;
}

export interface AdminSettingsBranchQuota {
  used: number;
  limit: number | null;
  remaining: number | null;
  isUnlimited: boolean;
  isExceeded: boolean;
  subscriptionStatus: string;
  hasActiveSubscription?: boolean;
  subscriptionBlocked?: boolean;
  planName: string | null;
}

export interface AdminSettingsBranchManagerOption {
  id: string;
  name: string;
  roleLabel: string | null;
  branchId: string;
  status: string;
}

export interface AdminSettingsBranchesHarnessProps {
  children: ReactNode;
  scenario?: AdminSettingsBranchesScenario;
}
