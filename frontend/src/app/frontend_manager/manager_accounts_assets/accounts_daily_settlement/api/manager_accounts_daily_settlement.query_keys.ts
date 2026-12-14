export const MANAGER_ACCOUNTS_DAILY_SETTLEMENT_QUERY_KEYS = {
  all: ['manager', 'accounts_assets', 'daily_settlement'] as const,
  list: (libraryId: string | undefined, settlementDate: string) =>
    ['manager', 'accounts_assets', 'daily_settlement', 'list', libraryId ?? 'active', settlementDate] as const,
  kpis: (libraryId: string | undefined, settlementDate: string) =>
    ['manager', 'accounts_assets', 'daily_settlement', 'kpis', libraryId ?? 'active', settlementDate] as const,
} as const;
