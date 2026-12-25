// api/admin_accounts_daily_settlement.query_keys.ts
import type {
  DailySettlementFilterParams,
  DailySettlementKpiFilterParams,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';

export interface AdminAccountsDailySettlementQueryScope {
  tenantId?: string;
  branchId?: string;
  userId?: string;
  role?: string;
}

export function buildDailySettlementScopeKey(scope?: AdminAccountsDailySettlementQueryScope): string {
  return `${scope?.tenantId ?? ''}|${scope?.branchId ?? ''}|${scope?.userId ?? ''}|${scope?.role ?? ''}`;
}

export const adminAccountsDailySettlementKeys = {
  all: ['admin_accounts_daily_settlement'] as const,
  lists: () => [...adminAccountsDailySettlementKeys.all, 'list'] as const,
  list: (scope: AdminAccountsDailySettlementQueryScope, filters?: DailySettlementFilterParams) =>
    [...adminAccountsDailySettlementKeys.lists(), scope, filters ?? {}] as const,
  details: () => [...adminAccountsDailySettlementKeys.all, 'detail'] as const,
  detail: (scope: AdminAccountsDailySettlementQueryScope, id: string) =>
    [...adminAccountsDailySettlementKeys.details(), scope, id] as const,
  kpis: (scope: AdminAccountsDailySettlementQueryScope, filters?: DailySettlementKpiFilterParams) =>
    [...adminAccountsDailySettlementKeys.all, 'kpis', scope, filters ?? {}] as const,
} as const;
