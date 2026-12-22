import enMessages from '@/app/frontend_manager/manager_accounts_assets/assets_register/locales/manager_assets_register_domain_en.json';
import hiMessages from '@/app/frontend_manager/manager_accounts_assets/assets_register/locales/manager_assets_register_domain_hi.json';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import React, { useState } from 'react';

interface ManagerAssetsRegisterHarnessProps {
  readonly children: React.ReactNode;
  readonly locale?: 'en' | 'hi';
}

export function ManagerAssetsRegisterHarness({
  children,
  locale = 'en',
}: ManagerAssetsRegisterHarnessProps): React.JSX.Element {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      }),
  );

  const messages = locale === 'hi' ? hiMessages : enMessages;

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
