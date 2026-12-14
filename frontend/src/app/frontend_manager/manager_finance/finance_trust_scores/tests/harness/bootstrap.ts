import enMessages from '@/app/frontend_manager/manager_finance/finance_trust_scores/locales/manager_finance_trust_scores_domain_en.json';
import { QueryClient } from '@tanstack/react-query';

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const trustScoresTestMessages = enMessages;
