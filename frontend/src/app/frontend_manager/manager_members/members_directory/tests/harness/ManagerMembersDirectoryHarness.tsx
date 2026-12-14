'use client';

import {
  createMembersDirectoryTestQueryClient,
  MANAGER_MEMBERS_DIRECTORY_TEST_MESSAGES,
} from '@/app/frontend_manager/manager_members/members_directory/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerMembersDirectoryHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createMembersDirectoryTestQueryClient());
  return (
    <NextIntlClientProvider locale="en" messages={MANAGER_MEMBERS_DIRECTORY_TEST_MESSAGES}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
