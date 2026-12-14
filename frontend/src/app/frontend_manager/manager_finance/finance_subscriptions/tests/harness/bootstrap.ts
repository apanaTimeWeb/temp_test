import enMessages from '@/app/frontend_manager/manager_finance/finance_subscriptions/locales/manager_finance_subscriptions_domain_en.json';
import { QueryClient } from '@tanstack/react-query';

export function createFinanceSubscriptionsTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const MANAGER_FINANCE_SUBSCRIPTIONS_TEST_MESSAGES = enMessages;
