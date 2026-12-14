import enMessages from '@/app/frontend_manager/manager_members/members_referral_bonus/locales/manager_members_referral_bonus_domain_en.json';
import { QueryClient } from '@tanstack/react-query';

export function createMembersReferralBonusTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const MANAGER_MEMBERS_REFERRAL_BONUS_TEST_MESSAGES = enMessages;
