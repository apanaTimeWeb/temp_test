import type { AdminCouponsKpis } from '@/app/frontend_admin/admin_members/members_coupons/api/admin_members_coupons_api';
import type { AdminCouponsCoupon,AdminCouponsFormOutput } from '@/app/frontend_admin/admin_members/members_coupons/schemas/AdminMembersCouponsSchema';
import type { DataGridColumn } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import type { ReactNode } from 'react';

export type AdminMembersCouponsScenario = 'ACTIVE' | 'EMPTY' | 'SERVER_500' | 'TIMEOUT' | 'UNAUTHORIZED';

export type AdminCouponsCreateDialogIntent = 'draft' | 'create';

export interface AdminCouponsCreateDialogProps {
  open: boolean;
  intent: AdminCouponsCreateDialogIntent;
  onOpenChange: (open: boolean) => void;
  onCreateDemoCoupon: (values: AdminCouponsFormOutput) => void;
  deleteOpen?: boolean;
  couponCode?: string;
  couponUsedCount?: number;
  onDeleteOpenChange?: (open: boolean) => void;
  onConfirmDelete?: () => void;
}

export interface AdminCouponsOverviewSectionProps {
  onCreateCoupon: () => void;
  onValidateDraft?: () => void;
  onEditCoupon?: (coupon: AdminCouponsCoupon) => void;
  onToggleCoupon?: (coupon: AdminCouponsCoupon) => void;
  onDeleteCoupon?: (coupon: AdminCouponsCoupon) => void;
  isMutating?: boolean;
  coupons: readonly AdminCouponsCoupon[];
  columns: readonly DataGridColumn<AdminCouponsCoupon>[];
  isError: boolean;
  isPending: boolean;
  onRetry: () => void;
  kpis?: AdminCouponsKpis | null;
}

export interface AdminMembersCouponsHarnessProps {
  children: ReactNode;
  scenario?: AdminMembersCouponsScenario;
}

export type AdminCouponsCouponAmountUnit = 'minor' | 'major';
export type AdminCouponsFormValuesType = 'Flat' | 'Percent';
