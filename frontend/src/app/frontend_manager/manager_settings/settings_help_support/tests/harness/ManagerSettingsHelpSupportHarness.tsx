import React, { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider, type AbstractIntlMessages } from 'next-intl';
import enMessages from '../../locales/manager_settings_help_support_domain_en.json';

interface ManagerSettingsHelpSupportHarnessProps {
  readonly children: React.ReactNode;
  readonly locale?: string;
  readonly messages?: AbstractIntlMessages;
}

export function ManagerSettingsHelpSupportHarness({
  children,
  locale = 'en',
  messages = enMessages,
}: ManagerSettingsHelpSupportHarnessProps): React.JSX.Element {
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
