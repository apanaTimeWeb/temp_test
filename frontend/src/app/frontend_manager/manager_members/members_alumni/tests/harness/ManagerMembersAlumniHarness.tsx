'use client';

import {
  createMembersAlumniTestQueryClient,
  MANAGER_MEMBERS_ALUMNI_TEST_MESSAGES,
} from '@/app/frontend_manager/manager_members/members_alumni/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerMembersAlumniHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createMembersAlumniTestQueryClient());
  return (
    <NextIntlClientProvider locale="en" messages={MANAGER_MEMBERS_ALUMNI_TEST_MESSAGES}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
