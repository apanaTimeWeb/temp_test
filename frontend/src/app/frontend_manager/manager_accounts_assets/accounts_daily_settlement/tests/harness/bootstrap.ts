import enMessages from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/locales/manager_accounts_daily_settlement_domain_en.json';
import { QueryClient } from '@tanstack/react-query';

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const dailySettlementTestMessages = enMessages;
