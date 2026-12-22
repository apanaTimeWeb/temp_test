import enMessages from '@/app/frontend_manager/manager_communication/communication_complaints/locales/manager_communication_complaints_domain_en.json';
import hiMessages from '@/app/frontend_manager/manager_communication/communication_complaints/locales/manager_communication_complaints_domain_hi.json';
import { QueryClient } from '@tanstack/react-query';

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const complaintsTestMessages = {
  en: enMessages,
  hi: hiMessages,
} as const;
