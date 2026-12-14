import React, { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider, type AbstractIntlMessages } from 'next-intl';
import enMessages from '../../locales/manager_settings_branch_info_domain_en.json';

interface ManagerSettingsBranchInfoHarnessProps {
  readonly children: React.ReactNode;
  readonly locale?: string;
  readonly messages?: AbstractIntlMessages;
}

export function ManagerSettingsBranchInfoHarness({
  children,
  locale = 'en',
  messages = enMessages,
}: ManagerSettingsBranchInfoHarnessProps): React.JSX.Element {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      }),
  );

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
