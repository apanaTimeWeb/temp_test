import type { Entry } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';

export const MANAGER_ACCOUNTS_DAILY_SETTLEMENT_SCENARIOS = {
  empty: [] as Entry[],
  populated: [
    {
      id: 1,
      shift: 'Morning',
      openingBalance: 1000,
      cashCollected: 4500,
      upiCollected: 3200,
      expenses: 400,
      closingBalance: 5100,
      settledBy: '',
      status: 'pending',
    },
    {
      id: 2,
      shift: 'Evening',
      openingBalance: 5100,
      cashCollected: 2800,
      upiCollected: 1900,
      expenses: 200,
      closingBalance: 7700,
      settledBy: 'Branch Manager',
      status: 'settled',
    },
  ] satisfies Entry[],
} as const;
