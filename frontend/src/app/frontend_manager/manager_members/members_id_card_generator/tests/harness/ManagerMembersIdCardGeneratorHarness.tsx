'use client';

import {
  createMembersIdCardGeneratorTestQueryClient,
  MANAGER_MEMBERS_ID_CARD_GENERATOR_TEST_MESSAGES,
} from '@/app/frontend_manager/manager_members/members_id_card_generator/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerMembersIdCardGeneratorHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createMembersIdCardGeneratorTestQueryClient());
  return (
    <NextIntlClientProvider locale="en" messages={MANAGER_MEMBERS_ID_CARD_GENERATOR_TEST_MESSAGES}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
