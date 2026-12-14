import messagesEn from '@/app/frontend_admin/admin_staff/staff_payroll/locales/admin_staff_payroll_en.json';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  locale?: string;
}

export function AdminStaffPayrollHarness({ children, locale = 'en' }: Props) {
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
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale={locale} messages={{ ADMIN_STAFF_PAYROLL: messagesEn }}>
        <div data-testid="admin-staff-payroll-harness">
          {children}
        </div>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}

export default AdminStaffPayrollHarness;
