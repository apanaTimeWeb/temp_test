import type { ManagerDailySettlementQueryScope } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';

function normalizeScope(scope?: ManagerDailySettlementQueryScope | string): {
  tenantId: string;
  branchId: string;
  userId: string;
} {
  if (typeof scope === 'string') {
    return { tenantId: scope || 'active', branchId: 'all', userId: 'anon' };
  }
  return {
    tenantId: scope?.tenantId || 'active',
    branchId: scope?.branchId ?? 'all',
    userId: scope?.userId ?? 'anon',
  };
}

export const MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS = {
  all: ['manager', 'accounts_assets', 'daily_settlement'] as const,
  scopedAll: (scope: ManagerDailySettlementQueryScope) => {
    const s = normalizeScope(scope);
    return ['manager', 'accounts_assets', 'daily_settlement', s.tenantId, s.branchId, s.userId] as const;
  },
  list: (libraryId: string | undefined, settlementDate: string) =>
    ['manager', 'accounts_assets', 'daily_settlement', 'list', libraryId ?? 'active', settlementDate] as const,
  kpis: (libraryId: string | undefined, settlementDate: string) =>
    ['manager', 'accounts_assets', 'daily_settlement', 'kpis', libraryId ?? 'active', settlementDate] as const,
  scopedList: (
    scope: ManagerDailySettlementQueryScope,
    settlementDate: string,
    status?: string,
    page?: number,
    limit?: number,
  ) => {
    const s = normalizeScope(scope);
    return [
      'manager',
      'accounts_assets',
      'daily_settlement',
      s.tenantId,
      s.branchId,
      s.userId,
      'list',
      settlementDate,
      status ?? 'all',
      page ?? 1,
      limit ?? 100,
    ] as const;
  },
  scopedKpis: (scope: ManagerDailySettlementQueryScope, settlementDate: string) => {
    const s = normalizeScope(scope);
    return [
      'manager',
      'accounts_assets',
      'daily_settlement',
      s.tenantId,
      s.branchId,
      s.userId,
      'kpis',
      settlementDate,
    ] as const;
  },
} as const;
