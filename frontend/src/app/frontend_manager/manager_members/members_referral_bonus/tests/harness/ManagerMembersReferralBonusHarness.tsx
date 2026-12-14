'use client';

import {
  createMembersReferralBonusTestQueryClient,
  MANAGER_MEMBERS_REFERRAL_BONUS_TEST_MESSAGES,
} from '@/app/frontend_manager/manager_members/members_referral_bonus/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerMembersReferralBonusHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createMembersReferralBonusTestQueryClient());
  return (
    <NextIntlClientProvider locale="en" messages={MANAGER_MEMBERS_REFERRAL_BONUS_TEST_MESSAGES}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
