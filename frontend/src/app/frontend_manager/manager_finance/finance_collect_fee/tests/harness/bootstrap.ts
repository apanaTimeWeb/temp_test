import enMessages from '@/app/frontend_manager/manager_finance/finance_collect_fee/locales/manager_finance_collect_fee_domain_en.json';
import { QueryClient } from '@tanstack/react-query';

export function createFinanceCollectFeeTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const MANAGER_FINANCE_COLLECT_FEE_TEST_MESSAGES = enMessages;
