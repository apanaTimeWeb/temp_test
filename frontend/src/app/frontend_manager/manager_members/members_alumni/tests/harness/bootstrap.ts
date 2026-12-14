import enMessages from '@/app/frontend_manager/manager_members/members_alumni/locales/manager_members_alumni_domain_en.json';
import { QueryClient } from '@tanstack/react-query';

export function createMembersAlumniTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const MANAGER_MEMBERS_ALUMNI_TEST_MESSAGES = enMessages;
