/** Module-local component props and UI/state types extracted from component files. */
import type { ManagerMembersAlumniSearchParams } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniMainTypes';
import type { ErrorInfo,ReactNode } from 'react';

export interface ManagerMembersAlumniErrorFallbackProps {
  onRetry: () => void;
}

export interface ManagerMembersAlumniErrorBoundaryProps {
  children: ReactNode;
  /** Optional host-provided, privacy-reviewed error reporting adapter. No telemetry is invented here. */
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

export interface ManagerMembersAlumniErrorBoundaryState {
  hasError: boolean;
}

export type MembersAlumniDepositStatus = 'Refunded' | 'Settled' | 'Held' | 'No Deposit';

export interface AlumniStudentOption {
  id: string;
  memberUuid?: string;
  name: string;
  phone: string;
  seat?: string;
  securityDeposit?: number;
  securityDepositMinor?: number;
  dueFeeMinor?: number;
  unpaidFineMinor?: number;
  department?: string;
  preparationFor?: string;
  status: string;
}

export type MembersAlumniRow = {
  id: string;
  memberId?: string;
  smartId?: string;
  name: string;
  phone: string;
  leftDate: string;
  duration: string;
  exam: string;
  currentStatus: string;
  designation?: string;
  testimonial?: string;
  depositSettlementStatus?: MembersAlumniDepositStatus;
  depositAmount?: number;
  depositAmountMinor?: number;
  currency?: string;
};

export type ManagerMembersAlumniPageProps = {
  searchParams?: Promise<ManagerMembersAlumniSearchParams>;
};
