import enMessages from '@/app/frontend_manager/manager_members/members_directory/locales/manager_members_directory_domain_en.json';
import { QueryClient } from '@tanstack/react-query';

export function createMembersDirectoryTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const MANAGER_MEMBERS_DIRECTORY_TEST_MESSAGES = enMessages;
