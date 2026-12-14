import enMessages from '@/app/frontend_manager/manager_members/members_group_admission/locales/manager_members_group_admission_domain_en.json';
import { QueryClient } from '@tanstack/react-query';

export function createMembersGroupAdmissionTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const MANAGER_MEMBERS_GROUP_ADMISSION_TEST_MESSAGES = enMessages;
