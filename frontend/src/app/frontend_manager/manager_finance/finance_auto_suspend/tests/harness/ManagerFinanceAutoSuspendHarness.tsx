'use client';

import {
  autoSuspendTestMessages,
  createTestQueryClient,
} from '@/app/frontend_manager/manager_finance/finance_auto_suspend/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerFinanceAutoSuspendHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createTestQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={autoSuspendTestMessages}>
        {children}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
