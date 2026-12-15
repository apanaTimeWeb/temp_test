import React, { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/locales/manager_assets_maintenance_domain_en.json';

interface ManagerAssetsMaintenanceHarnessProps {
  readonly children: React.ReactNode;
}

export function ManagerAssetsMaintenanceHarness({
  children,
}: ManagerAssetsMaintenanceHarnessProps): React.JSX.Element {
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
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
