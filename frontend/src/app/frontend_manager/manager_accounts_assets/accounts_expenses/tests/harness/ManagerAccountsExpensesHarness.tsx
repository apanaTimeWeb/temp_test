'use client';

import {
  createTestQueryClient,
  expensesTestMessages,
  expensesTestMessagesHi,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

interface HarnessProps {
  children: ReactNode;
  locale?: 'en' | 'hi';
}

export function ManagerAccountsExpensesHarness({ children, locale = 'en' }: HarnessProps) {
  const [queryClient] = useState(() => createTestQueryClient());
  const messages = locale === 'hi' ? expensesTestMessagesHi : expensesTestMessages;
  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale={locale} messages={messages}>
        {children}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
