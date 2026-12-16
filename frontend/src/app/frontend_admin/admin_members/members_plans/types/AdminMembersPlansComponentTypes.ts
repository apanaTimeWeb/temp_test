import type { AdminPlansFormValues,AdminPlansPlan } from '@/app/frontend_admin/admin_members/members_plans/schemas/AdminMembersPlansSchema';
import type React from 'react';
import type { ReactNode } from 'react';

export type AdminMembersPlansScenario = 'ACTIVE' | 'EMPTY' | 'SERVER_500' | 'TIMEOUT' | 'UNAUTHORIZED';

export interface AdminPlansDeleteDialogProps {
  open: boolean;
  planName: string;
  onClose: () => void;
  onConfirm: () => void;
}

export interface AdminPlansEmptyStateProps {
  title?: string;
  description?: string;
}

export interface AdminPlansErrorBoundaryProps { children: React.ReactNode; }

export interface AdminPlansErrorBoundaryState { hasError: boolean; }

export interface AdminPlansFormDialogProps {
  open: boolean;
  editingPlan: AdminPlansPlan | null;
  onClose: () => void;
  onValidated: (values: AdminPlansFormValues) => void;
}

export interface AdminMembersPlansHarnessProps {
  children: ReactNode;
  scenario?: AdminMembersPlansScenario;
}

export type AdminPlansPlanAmountUnit = 'minor' | 'major';

export interface ShiftPriceConfig {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  monthlyPrice: number;
  hours: string;
  badge: string;
}

export interface DurationTierConfig {
  id: string;
  name: string;
  months: number;
  discountPercent: number;
}

export interface LibraryPricingConfig {
  shifts: ShiftPriceConfig[];
  durationTiers: DurationTierConfig[];
  lockerMonthlyFee: number;
  reservedSeatMonthlyFee: number;
  multiShiftDiscountPercent: number;
  defaultRegistrationFee: number;
  defaultSecurityDeposit: number;
}

export interface CalculationInput {
  selectedShifts: string[];
  planDurationKey: string;
  floor?: string;
  hasLocker?: boolean;
  manualDiscount?: number;
  registrationFee?: number;
  securityDeposit?: number;
}

export interface BreakdownItem {
  label: string;
  amount: number;
  isNegative?: boolean;
}

export interface CalculationResult {
  monthlyBaseShiftFee: number;
  comboDiscountMonthly: number;
  effectiveMonthlyShiftFee: number;
  monthlyLockerFee: number;
  monthlySeatSurcharge: number;
  totalMonthlyRate: number;
  durationMonths: number;
  durationLabel: string;
  grossTenureFee: number;
  tenureDiscountPercent: number;
  tenureDiscountAmount: number;
  registrationFeeAmount: number;
  securityDepositAmount: number;
  netBeforeManualDiscount: number;
  manualDiscountAmount: number;
  finalPayable: number;
  breakdown: BreakdownItem[];
}

