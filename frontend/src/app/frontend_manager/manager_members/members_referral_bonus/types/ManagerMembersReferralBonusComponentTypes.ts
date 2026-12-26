/** Module-local component props and UI/state types extracted from component files. */
import type { ErrorInfo,ReactNode } from 'react';

export interface ManagerMembersReferralBonusErrorFallbackProps {
  onRetry: () => void;
}

export interface ManagerMembersReferralBonusErrorBoundaryProps {
  children: ReactNode;
  /** Optional host-provided, privacy-reviewed error reporting adapter. No telemetry is invented here. */
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

export interface ManagerMembersReferralBonusErrorBoundaryState {
  hasError: boolean;
}

export type ReferralRow = {
  id: string;
  referrerMemberId?: string;
  referredMemberId?: string;
  referrer: string;
  referred: string;
  date: string;
  status: string;
  bonus: string;
  bonusMinor?: number;
  redeemedMinor?: number;
  balanceMinor?: number;
  currency?: string;
  method: string;
  latestMode?: string | null;
  latestVoucherId?: string | null;
  appliedRenewalDate?: string;
  appliedDiscountAmount?: number;
  adjustedPlan?: string;
};

export type ReferralStatusFilter = 'All' | 'Credited' | 'Pending' | 'Partial' | 'Adjusted in Renewal';

export interface ManagerMembersReferralBonusTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}
