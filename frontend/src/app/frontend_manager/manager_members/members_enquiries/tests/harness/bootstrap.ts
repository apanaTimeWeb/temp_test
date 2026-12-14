import enMessages from '@/app/frontend_manager/manager_members/members_enquiries/locales/manager_members_enquiries_domain_en.json';
import { QueryClient } from '@tanstack/react-query';

export function createMembersEnquiriesTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const MANAGER_MEMBERS_ENQUIRIES_TEST_MESSAGES = enMessages;
