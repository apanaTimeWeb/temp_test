import React, { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/locales/manager_assets_maintenance_domain_en.json';
import hiMessages from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/locales/manager_assets_maintenance_domain_hi.json';

interface Props {
  readonly children: React.ReactNode;
  readonly locale?: 'en' | 'hi';
}

export function ManagerAssetsMaintenanceHarness({ children, locale = 'en' }: Props): React.JSX.Element {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } }),
  );
  const messages = locale === 'hi' ? hiMessages : enMessages;
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
