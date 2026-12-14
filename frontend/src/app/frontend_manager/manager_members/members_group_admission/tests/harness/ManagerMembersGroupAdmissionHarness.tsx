'use client';

import {
  createMembersGroupAdmissionTestQueryClient,
  MANAGER_MEMBERS_GROUP_ADMISSION_TEST_MESSAGES,
} from '@/app/frontend_manager/manager_members/members_group_admission/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerMembersGroupAdmissionHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createMembersGroupAdmissionTestQueryClient());
  return (
    <NextIntlClientProvider locale="en" messages={MANAGER_MEMBERS_GROUP_ADMISSION_TEST_MESSAGES}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
