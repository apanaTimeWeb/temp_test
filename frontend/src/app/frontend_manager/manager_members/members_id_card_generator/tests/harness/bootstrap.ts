import enMessages from '@/app/frontend_manager/manager_members/members_id_card_generator/locales/manager_members_id_card_generator_domain_en.json';
import { QueryClient } from '@tanstack/react-query';

export function createMembersIdCardGeneratorTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const MANAGER_MEMBERS_ID_CARD_GENERATOR_TEST_MESSAGES = enMessages;
