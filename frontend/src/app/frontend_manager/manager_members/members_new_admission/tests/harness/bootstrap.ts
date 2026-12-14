import enMessages from '@/app/frontend_manager/manager_members/members_new_admission/locales/manager_members_new_admission_domain_en.json';
import { QueryClient } from '@tanstack/react-query';

export function createMembersNewAdmissionTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const MANAGER_MEMBERS_NEW_ADMISSION_TEST_MESSAGES = enMessages;
