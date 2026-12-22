import enMessages from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/locales/manager_accounts_expenses_domain_en.json';
import hiMessages from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/locales/manager_accounts_expenses_domain_hi.json';
import { QueryClient } from '@tanstack/react-query';

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const expensesTestMessages = enMessages;
export const expensesTestMessagesHi = hiMessages;
