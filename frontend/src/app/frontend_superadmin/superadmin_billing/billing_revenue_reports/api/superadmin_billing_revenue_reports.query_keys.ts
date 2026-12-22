// RESPONSIBILITY: Canonical session-scoped TanStack Query key factory for superadmin_billing/billing_revenue_reports.
import type { BillingOutstandingFilterParams } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/api/superadmin_billing_revenue_reports.api';

export interface BillingRevenueReportsQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin', 'billing_revenue_reports'] as const;

export const SUPERADMIN_BILLING_REVENUE_REPORTS_QUERY_KEYS = {
  all: BASE,
  list: () => [...BASE, 'list'] as const,
  scopedAll: (scope: BillingRevenueReportsQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon'] as const,
  scopedList: (scope: BillingRevenueReportsQueryScope, filters?: BillingOutstandingFilterParams) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'list', filters ?? {}] as const,
} as const;
