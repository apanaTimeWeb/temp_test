'use client';

import {
  createMembersEnquiriesTestQueryClient,
  MANAGER_MEMBERS_ENQUIRIES_TEST_MESSAGES,
} from '@/app/frontend_manager/manager_members/members_enquiries/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerMembersEnquiriesHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createMembersEnquiriesTestQueryClient());
  return (
    <NextIntlClientProvider locale="en" messages={MANAGER_MEMBERS_ENQUIRIES_TEST_MESSAGES}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
